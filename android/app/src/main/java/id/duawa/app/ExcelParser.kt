package id.duawa.app

import android.content.ContentResolver
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Xml
import org.json.JSONArray
import org.json.JSONObject
import org.xmlpull.v1.XmlPullParser
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.math.BigDecimal
import java.math.RoundingMode
import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import java.util.zip.ZipInputStream
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Parser offline untuk file .xlsx, .csv, dan .tsv tanpa dependensi eksternal.
 * Mendukung gaya asli Excel (warna fill, warna/ukuran/bold/italic font, border,
 * perataan, wrap text, merge cells, lebar kolom, tinggi baris, format angka/tanggal/persen,
 * tema warna, dan pane freeze bawaan sheet).
 */
object ExcelParser {

    private const val MAX_ENTRY_BYTES = 16 * 1024 * 1024
    private const val MAX_ROWS = 3000
    private const val MAX_COLS = 80

    private val DEFAULT_THEME_COLORS = arrayOf(
        "FFFFFF", // 0: lt1
        "000000", // 1: dk1
        "EEECE1", // 2: lt2
        "1F497D", // 3: dk2
        "4F81BD", // 4: accent1
        "C0504D", // 5: accent2
        "9BBB59", // 6: accent3
        "8064A2", // 7: accent4
        "4BACC6", // 8: accent5
        "F79646", // 9: accent6
        "0000FF", // 10: hlink
        "800080"  // 11: folHlink
    )

    private val INDEXED_COLORS = arrayOf(
        "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF",
        "000000", "FFFFFF", "FF0000", "00FF00", "0000FF", "FFFF00", "FF00FF", "00FFFF",
        "800000", "008000", "000080", "808000", "800080", "008080", "C0C0C0", "808080",
        "9999FF", "993366", "FFFFCC", "CCFFFF", "660066", "FF8080", "0066CC", "CCCCFF",
        "000080", "FF00FF", "FFFF00", "00FFFF", "800080", "800000", "008080", "0000FF",
        "00CCFF", "CCFFFF", "CCFFCC", "FFFF99", "99CCFF", "FF99CC", "CC99FF", "FFCC99",
        "3366FF", "33CCCC", "99CC00", "FFCC00", "FF9900", "FF6600", "666699", "969696",
        "003366", "339966", "003300", "333300", "993300", "993366", "333399", "333333"
    )

    private val BUILTIN_NUM_FMTS = mapOf(
        0 to "General",
        1 to "0",
        2 to "0.00",
        3 to "#,##0",
        4 to "#,##0.00",
        9 to "0%",
        10 to "0.00%",
        11 to "0.00E+00",
        12 to "# ?/?",
        13 to "# ??/??",
        14 to "dd/mm/yyyy",
        15 to "d-mmm-yy",
        16 to "d-mmm",
        17 to "mmm-yy",
        18 to "h:mm AM/PM",
        19 to "h:mm:ss AM/PM",
        20 to "h:mm",
        21 to "h:mm:ss",
        22 to "dd/mm/yyyy h:mm",
        37 to "#,##0 ;(#,##0)",
        38 to "#,##0 ;[Red](#,##0)",
        39 to "#,##0.00;(#,##0.00)",
        40 to "#,##0.00;[Red](#,##0.00)",
        45 to "mm:ss",
        46 to "[h]:mm:ss",
        47 to "mmss.0",
        48 to "##0.0E+0",
        49 to "@"
    )

    data class ParseResult(
        val fileName: String,
        val json: String
    )

    private data class SheetDef(val name: String, val relId: String)

    private data class FontStyle(
        val bold: Boolean = false,
        val italic: Boolean = false,
        val underline: Boolean = false,
        val strike: Boolean = false,
        val sizePt: Double = 0.0,
        val colorHex: String? = null
    )

    private data class BorderSide(
        val style: String? = null,
        val colorHex: String? = null
    )

    private data class BorderStyle(
        val left: BorderSide = BorderSide(),
        val right: BorderSide = BorderSide(),
        val top: BorderSide = BorderSide(),
        val bottom: BorderSide = BorderSide()
    )

    private data class CellXf(
        val numFmtId: Int = 0,
        val fontId: Int = 0,
        val fillId: Int = 0,
        val borderId: Int = 0,
        val alignH: String? = null,
        val alignV: String? = null,
        val wrapText: Boolean = false
    )

    private class StyleBook(
        val themeColors: Array<String>,
        val numFmts: Map<Int, String>,
        val fonts: List<FontStyle>,
        val fills: List<String?>,
        val borders: List<BorderStyle>,
        val xfs: List<CellXf>
    ) {
        private val styleCache = HashMap<Int, JSONObject>()

        fun getFormatCode(numFmtId: Int): String {
            return numFmts[numFmtId] ?: BUILTIN_NUM_FMTS[numFmtId] ?: "General"
        }

        fun getXf(styleIdx: Int): CellXf? {
            return if (styleIdx in xfs.indices) xfs[styleIdx] else null
        }

        fun toStyleJson(styleIdx: Int): JSONObject? {
            if (styleIdx !in xfs.indices) return null
            styleCache[styleIdx]?.let { return it }

            val xf = xfs[styleIdx]
            val obj = JSONObject()

            val font = if (xf.fontId in fonts.indices) fonts[xf.fontId] else null
            if (font != null) {
                if (font.bold) obj.put("b", true)
                if (font.italic) obj.put("i", true)
                if (font.underline) obj.put("u", true)
                if (font.strike) obj.put("s", true)
                if (font.sizePt in 5.0..72.0) {
                    obj.put("fs", (font.sizePt * 1.25).roundToInt())
                }
                if (!font.colorHex.isNullOrBlank()) {
                    obj.put("fc", font.colorHex)
                }
            }

            val bg = if (xf.fillId in fills.indices) fills[xf.fillId] else null
            if (!bg.isNullOrBlank()) {
                obj.put("bg", bg)
            }

            val border = if (xf.borderId in borders.indices) borders[xf.borderId] else null
            if (border != null) {
                borderCss(border.left)?.let { obj.put("bl", it) }
                borderCss(border.right)?.let { obj.put("br", it) }
                borderCss(border.top)?.let { obj.put("bt", it) }
                borderCss(border.bottom)?.let { obj.put("bb", it) }
            }

            when (xf.alignH) {
                "left", "center", "right", "justify" -> obj.put("ha", xf.alignH)
                "centerContinuous" -> obj.put("ha", "center")
            }
            when (xf.alignV) {
                "top" -> obj.put("va", "top")
                "center" -> obj.put("va", "middle")
                "bottom" -> obj.put("va", "bottom")
                "justify" -> obj.put("va", "top")
            }
            if (xf.wrapText) {
                obj.put("w", true)
            }

            styleCache[styleIdx] = obj
            return obj
        }

        private fun borderCss(side: BorderSide): String? {
            val st = side.style ?: return null
            if (st == "none" || st.isBlank()) return null
            val color = side.colorHex ?: "#334155"
            return when (st) {
                "double" -> "3px double $color"
                "thick" -> "2.5px solid $color"
                "medium", "mediumDashed", "mediumDashDot", "mediumDashDotDot", "slantDashDot" -> {
                    if (st.contains("Dash", ignoreCase = true)) "2px dashed $color" else "2px solid $color"
                }
                "dotted", "hair" -> "1px dotted $color"
                "dashed", "dashDot", "dashDotDot" -> "1px dashed $color"
                else -> "1px solid $color"
            }
        }
    }

    private data class MergeRange(val r1: Int, val c1: Int, val r2: Int, val c2: Int)

    fun queryDisplayName(resolver: ContentResolver, uri: Uri): String {
        var name = "Dokumen"
        try {
            resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
                if (cursor.moveToFirst()) {
                    val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0) {
                        val value = cursor.getString(idx)
                        if (!value.isNullOrBlank()) name = value
                    }
                }
            }
        } catch (_: Exception) {
            name = uri.lastPathSegment ?: "Dokumen"
        }
        return name
    }

    fun parse(resolver: ContentResolver, uri: Uri): ParseResult {
        val fileName = queryDisplayName(resolver, uri)
        val lower = fileName.lowercase(Locale.ROOT)
        val mime = (resolver.getType(uri) ?: "").lowercase(Locale.ROOT)

        if (lower.endsWith(".xls") && !lower.endsWith(".xlsx")) {
            throw IllegalArgumentException(
                "Format .xls lama tidak didukung langsung. Silakan simpan ulang sebagai .xlsx atau .csv."
            )
        }

        val input = resolver.openInputStream(uri)
            ?: throw IllegalStateException("Tidak dapat membuka file yang dipilih.")

        input.use { stream ->
            val root = if (
                lower.endsWith(".xlsx") ||
                mime.contains("spreadsheetml")
            ) {
                parseXlsx(stream, fileName)
            } else if (
                lower.endsWith(".csv") ||
                lower.endsWith(".tsv") ||
                mime.contains("csv") ||
                mime.contains("tab-separated")
            ) {
                val forceTab = lower.endsWith(".tsv") || mime.contains("tab-separated")
                parseDelimited(stream, fileName, forceTab)
            } else {
                val bytes = readLimited(stream, MAX_ENTRY_BYTES)
                if (bytes.size >= 2 && bytes[0] == 0x50.toByte() && bytes[1] == 0x4B.toByte()) {
                    parseXlsx(ByteArrayInputStream(bytes), fileName)
                } else {
                    parseDelimited(ByteArrayInputStream(bytes), fileName, false)
                }
            }
            return ParseResult(fileName, root.toString())
        }
    }

    private fun parseXlsx(stream: InputStream, fileName: String): JSONObject {
        val entries = HashMap<String, ByteArray>()
        ZipInputStream(stream).use { zis ->
            var entry = zis.nextEntry
            while (entry != null) {
                val normName = entry.name.replace('\\', '/').trimStart('/')
                if (!entry.isDirectory && (
                        normName == "xl/workbook.xml" ||
                        normName == "xl/_rels/workbook.xml.rels" ||
                        normName == "xl/sharedStrings.xml" ||
                        normName == "xl/styles.xml" ||
                        normName == "xl/theme/theme1.xml" ||
                        (normName.startsWith("xl/worksheets/") && normName.endsWith(".xml"))
                    )
                ) {
                    entries[normName] = readLimited(zis, MAX_ENTRY_BYTES)
                }
                zis.closeEntry()
                entry = zis.nextEntry
            }
        }

        if (!entries.containsKey("xl/workbook.xml")) {
            throw IllegalArgumentException("File .xlsx tidak valid atau rusak (workbook.xml tidak ditemukan).")
        }

        val sharedStrings = entries["xl/sharedStrings.xml"]?.let {
            try { parseSharedStrings(it) } catch (_: Exception) { emptyList() }
        } ?: emptyList()

        val themeColors = entries["xl/theme/theme1.xml"]?.let {
            try { parseThemeColors(it) } catch (_: Exception) { DEFAULT_THEME_COLORS.clone() }
        } ?: DEFAULT_THEME_COLORS.clone()

        val styleBook = entries["xl/styles.xml"]?.let {
            try { parseStyles(it, themeColors) } catch (_: Exception) { null }
        }

        val relMap = entries["xl/_rels/workbook.xml.rels"]?.let { parseRelationships(it) } ?: emptyMap()
        val wbInfo = parseWorkbookInfo(entries["xl/workbook.xml"]!!)

        val sheetsJson = JSONArray()
        for ((index, def) in wbInfo.sheets.withIndex()) {
            val rawTarget = relMap[def.relId] ?: "worksheets/sheet${index + 1}.xml"
            val targetPath = normalizeSheetPath(rawTarget)
            val sheetBytes = entries[targetPath] ?: continue
            val parsedSheet = parseWorksheet(def.name, sheetBytes, sharedStrings, styleBook, wbInfo.date1904)
            sheetsJson.put(parsedSheet)
        }

        if (sheetsJson.length() == 0) {
            val fallbackKeys = entries.keys
                .filter { it.startsWith("xl/worksheets/") && it.endsWith(".xml") }
                .sorted()
            for ((i, key) in fallbackKeys.withIndex()) {
                entries[key]?.let {
                    sheetsJson.put(parseWorksheet("Sheet ${i + 1}", it, sharedStrings, styleBook, wbInfo.date1904))
                }
            }
        }

        return JSONObject().apply {
            put("fileName", fileName)
            put("sheets", sheetsJson)
        }
    }

    private data class WorkbookInfo(val sheets: List<SheetDef>, val date1904: Boolean)

    private fun parseWorkbookInfo(bytes: ByteArray): WorkbookInfo {
        val list = ArrayList<SheetDef>()
        var date1904 = false
        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG) {
                when (localName(parser.name)) {
                    "workbookPr" -> {
                        val d = parser.getAttributeValue(null, "date1904")
                        if (d == "1" || d.equals("true", ignoreCase = true)) {
                            date1904 = true
                        }
                    }
                    "sheet" -> {
                        val name = parser.getAttributeValue(null, "name") ?: "Sheet ${list.size + 1}"
                        val relId = parser.getAttributeValue(null, "r:id")
                            ?: findAttrByLocalName(parser, "id")
                            ?: ""
                        list.add(SheetDef(name, relId))
                    }
                }
            }
            event = parser.next()
        }
        return WorkbookInfo(list, date1904)
    }

    private fun parseRelationships(bytes: ByteArray): Map<String, String> {
        val map = HashMap<String, String>()
        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG && localName(parser.name) == "Relationship") {
                val id = parser.getAttributeValue(null, "Id")
                val target = parser.getAttributeValue(null, "Target")
                if (!id.isNullOrBlank() && !target.isNullOrBlank()) {
                    map[id] = target
                }
            }
            event = parser.next()
        }
        return map
    }

    private fun parseThemeColors(bytes: ByteArray): Array<String> {
        val colors = DEFAULT_THEME_COLORS.clone()
        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var inClrScheme = false
        var activeSlot = -1

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            when (event) {
                XmlPullParser.START_TAG -> {
                    val tag = localName(parser.name)
                    if (tag == "clrScheme") {
                        inClrScheme = true
                    } else if (inClrScheme) {
                        val slot = when (tag) {
                            "lt1" -> 0
                            "dk1" -> 1
                            "lt2" -> 2
                            "dk2" -> 3
                            "accent1" -> 4
                            "accent2" -> 5
                            "accent3" -> 6
                            "accent4" -> 7
                            "accent5" -> 8
                            "accent6" -> 9
                            "hlink" -> 10
                            "folHlink" -> 11
                            else -> -1
                        }
                        if (slot >= 0) {
                            activeSlot = slot
                        } else if (activeSlot >= 0) {
                            val valHex = when (tag) {
                                "srgbClr" -> parser.getAttributeValue(null, "val")
                                "sysClr" -> parser.getAttributeValue(null, "lastClr")
                                    ?: parser.getAttributeValue(null, "val")
                                else -> null
                            }
                            val cleaned = cleanHex6(valHex)
                            if (cleaned != null) {
                                colors[activeSlot] = cleaned
                            }
                        }
                    }
                }
                XmlPullParser.END_TAG -> {
                    val tag = localName(parser.name)
                    if (tag == "clrScheme") {
                        inClrScheme = false
                        activeSlot = -1
                    } else if (tag in setOf(
                            "lt1", "dk1", "lt2", "dk2", "accent1", "accent2",
                            "accent3", "accent4", "accent5", "accent6", "hlink", "folHlink"
                        )
                    ) {
                        activeSlot = -1
                    }
                }
            }
            event = parser.next()
        }
        return colors
    }

    private fun parseStyles(bytes: ByteArray, themeColors: Array<String>): StyleBook {
        val numFmts = HashMap<Int, String>()
        val fonts = ArrayList<FontStyle>()
        val fills = ArrayList<String?>()
        val borders = ArrayList<BorderStyle>()
        val xfs = ArrayList<CellXf>()

        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var section = ""

        // Font state
        var inFont = false
        var fBold = false
        var fItalic = false
        var fUnderline = false
        var fStrike = false
        var fSize = 0.0
        var fColor: String? = null

        // Fill state
        var inFill = false
        var fillPattern = ""
        var fillFg: String? = null
        var fillBg: String? = null

        // Border state
        var inBorder = false
        var borderSideName = ""
        var bLeft = BorderSide()
        var bRight = BorderSide()
        var bTop = BorderSide()
        var bBottom = BorderSide()
        var sideStyle: String? = null
        var sideColor: String? = null

        // CellXf state
        var inXf = false
        var xfNumFmt = 0
        var xfFont = 0
        var xfFill = 0
        var xfBorder = 0
        var xfAlignH: String? = null
        var xfAlignV: String? = null
        var xfWrap = false

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            when (event) {
                XmlPullParser.START_TAG -> {
                    val tag = localName(parser.name)
                    when (tag) {
                        "numFmts", "fonts", "fills", "borders", "cellXfs", "cellStyleXfs" -> section = tag
                        "numFmt" -> if (section == "numFmts") {
                            val id = parser.getAttributeValue(null, "numFmtId")?.toIntOrNull()
                            val code = parser.getAttributeValue(null, "formatCode")
                            if (id != null && !code.isNullOrBlank()) {
                                numFmts[id] = code
                            }
                        }
                        "font" -> if (section == "fonts") {
                            inFont = true
                            fBold = false
                            fItalic = false
                            fUnderline = false
                            fStrike = false
                            fSize = 0.0
                            fColor = null
                        }
                        "b" -> if (inFont) {
                            val v = parser.getAttributeValue(null, "val")
                            fBold = v == null || (v != "0" && !v.equals("false", ignoreCase = true))
                        }
                        "i" -> if (inFont) {
                            val v = parser.getAttributeValue(null, "val")
                            fItalic = v == null || (v != "0" && !v.equals("false", ignoreCase = true))
                        }
                        "u" -> if (inFont) {
                            val v = parser.getAttributeValue(null, "val")
                            fUnderline = v == null || v != "none"
                        }
                        "strike" -> if (inFont) {
                            val v = parser.getAttributeValue(null, "val")
                            fStrike = v == null || (v != "0" && !v.equals("false", ignoreCase = true))
                        }
                        "sz" -> if (inFont) {
                            fSize = parser.getAttributeValue(null, "val")?.toDoubleOrNull() ?: 0.0
                        }
                        "color" -> {
                            val hex = resolveColor(parser, themeColors)
                            if (inFont) fColor = hex
                            else if (inBorder && borderSideName.isNotEmpty()) sideColor = hex
                        }
                        "fill" -> if (section == "fills") {
                            inFill = true
                            fillPattern = ""
                            fillFg = null
                            fillBg = null
                        }
                        "patternFill" -> if (inFill) {
                            fillPattern = parser.getAttributeValue(null, "patternType") ?: ""
                        }
                        "fgColor" -> if (inFill) {
                            fillFg = resolveColor(parser, themeColors)
                        }
                        "bgColor" -> if (inFill) {
                            fillBg = resolveColor(parser, themeColors)
                        }
                        "border" -> if (section == "borders") {
                            inBorder = true
                            borderSideName = ""
                            bLeft = BorderSide()
                            bRight = BorderSide()
                            bTop = BorderSide()
                            bBottom = BorderSide()
                        }
                        "left", "right", "top", "bottom" -> if (inBorder) {
                            borderSideName = tag
                            sideStyle = parser.getAttributeValue(null, "style")
                            sideColor = null
                        }
                        "xf" -> if (section == "cellXfs") {
                            inXf = true
                            xfNumFmt = parser.getAttributeValue(null, "numFmtId")?.toIntOrNull() ?: 0
                            xfFont = parser.getAttributeValue(null, "fontId")?.toIntOrNull() ?: 0
                            xfFill = parser.getAttributeValue(null, "fillId")?.toIntOrNull() ?: 0
                            xfBorder = parser.getAttributeValue(null, "borderId")?.toIntOrNull() ?: 0
                            xfAlignH = null
                            xfAlignV = null
                            xfWrap = false
                        }
                        "alignment" -> if (inXf) {
                            xfAlignH = parser.getAttributeValue(null, "horizontal")
                            xfAlignV = parser.getAttributeValue(null, "vertical")
                            val w = parser.getAttributeValue(null, "wrapText")
                            xfWrap = w == "1" || w.equals("true", ignoreCase = true)
                        }
                    }
                }
                XmlPullParser.END_TAG -> {
                    val tag = localName(parser.name)
                    when (tag) {
                        "numFmts", "fonts", "fills", "borders", "cellXfs", "cellStyleXfs" -> {
                            if (section == tag) section = ""
                        }
                        "font" -> if (inFont) {
                            fonts.add(FontStyle(fBold, fItalic, fUnderline, fStrike, fSize, fColor))
                            inFont = false
                        }
                        "fill" -> if (inFill) {
                            val resolvedFill = if (fillPattern == "solid") {
                                fillFg ?: fillBg
                            } else if (fillPattern.isNotEmpty() && fillPattern != "none" && fillPattern != "gray125") {
                                fillBg ?: fillFg
                            } else {
                                null
                            }
                            fills.add(resolvedFill)
                            inFill = false
                        }
                        "left", "right", "top", "bottom" -> if (inBorder && borderSideName == tag) {
                            val side = BorderSide(sideStyle, sideColor)
                            when (tag) {
                                "left" -> bLeft = side
                                "right" -> bRight = side
                                "top" -> bTop = side
                                "bottom" -> bBottom = side
                            }
                            borderSideName = ""
                        }
                        "border" -> if (inBorder) {
                            borders.add(BorderStyle(bLeft, bRight, bTop, bBottom))
                            inBorder = false
                        }
                        "xf" -> if (inXf) {
                            xfs.add(CellXf(xfNumFmt, xfFont, xfFill, xfBorder, xfAlignH, xfAlignV, xfWrap))
                            inXf = false
                        }
                    }
                }
            }
            event = parser.next()
        }

        return StyleBook(themeColors, numFmts, fonts, fills, borders, xfs)
    }

    private fun resolveColor(parser: XmlPullParser, themeColors: Array<String>): String? {
        val rgb = parser.getAttributeValue(null, "rgb")
        val theme = parser.getAttributeValue(null, "theme")?.toIntOrNull()
        val indexed = parser.getAttributeValue(null, "indexed")?.toIntOrNull()
        val tint = parser.getAttributeValue(null, "tint")?.toDoubleOrNull() ?: 0.0

        val baseHex = when {
            !rgb.isNullOrBlank() -> cleanHex6(rgb)
            theme != null && theme in themeColors.indices -> themeColors[theme]
            indexed != null && indexed in INDEXED_COLORS.indices -> INDEXED_COLORS[indexed]
            else -> null
        } ?: return null

        val finalHex = if (abs(tint) > 0.001) applyTint(baseHex, tint) else baseHex
        return "#$finalHex"
    }

    private fun cleanHex6(raw: String?): String? {
        if (raw.isNullOrBlank()) return null
        val cleaned = raw.trim().removePrefix("#").uppercase(Locale.ROOT)
        return when (cleaned.length) {
            8 -> cleaned.substring(2) // AARRGGBB -> RRGGBB
            6 -> cleaned
            else -> null
        }
    }

    private fun applyTint(hex6: String, tint: Double): String {
        val r = hex6.substring(0, 2).toInt(16) / 255.0
        val g = hex6.substring(2, 4).toInt(16) / 255.0
        val b = hex6.substring(4, 6).toInt(16) / 255.0

        val maxC = max(r, max(g, b))
        val minC = min(r, min(g, b))
        var l = (maxC + minC) / 2.0
        val d = maxC - minC
        var h = 0.0
        var s = 0.0

        if (d > 1e-6) {
            s = if (l > 0.5) d / (2.0 - maxC - minC) else d / (maxC + minC)
            h = when (maxC) {
                r -> (g - b) / d + (if (g < b) 6.0 else 0.0)
                g -> (b - r) / d + 2.0
                else -> (r - g) / d + 4.0
            }
            h /= 6.0
        }

        l = if (tint < 0) l * (1.0 + tint) else l * (1.0 - tint) + tint
        l = l.coerceIn(0.0, 1.0)

        val (rr, gg, bb) = if (s <= 1e-6) {
            Triple(l, l, l)
        } else {
            val q = if (l < 0.5) l * (1.0 + s) else l + s - l * s
            val p = 2.0 * l - q
            Triple(hue2rgb(p, q, h + 1.0 / 3.0), hue2rgb(p, q, h), hue2rgb(p, q, h - 1.0 / 3.0))
        }

        val ri = (rr * 255.0).roundToInt().coerceIn(0, 255)
        val gi = (gg * 255.0).roundToInt().coerceIn(0, 255)
        val bi = (bb * 255.0).roundToInt().coerceIn(0, 255)
        return String.format(Locale.ROOT, "%02X%02X%02X", ri, gi, bi)
    }

    private fun hue2rgb(p: Double, q: Double, tRaw: Double): Double {
        var t = tRaw
        if (t < 0.0) t += 1.0
        if (t > 1.0) t -= 1.0
        return when {
            t < 1.0 / 6.0 -> p + (q - p) * 6.0 * t
            t < 1.0 / 2.0 -> q
            t < 2.0 / 3.0 -> p + (q - p) * (2.0 / 3.0 - t) * 6.0
            else -> p
        }
    }

    private fun parseSharedStrings(bytes: ByteArray): List<String> {
        val result = ArrayList<String>()
        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var inSi = false
        var inT = false
        var inRPh = false
        val current = StringBuilder()

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            when (event) {
                XmlPullParser.START_TAG -> {
                    val tag = localName(parser.name)
                    if (tag == "si") {
                        inSi = true
                        inRPh = false
                        current.setLength(0)
                    } else if (inSi && tag == "rPh") {
                        inRPh = true
                    } else if (inSi && !inRPh && tag == "t") {
                        inT = true
                    }
                }
                XmlPullParser.TEXT -> {
                    if (inSi && !inRPh && inT) current.append(parser.text)
                }
                XmlPullParser.END_TAG -> {
                    val tag = localName(parser.name)
                    when (tag) {
                        "t" -> inT = false
                        "rPh" -> inRPh = false
                        "si" -> {
                            result.add(current.toString())
                            inSi = false
                            inRPh = false
                        }
                    }
                }
            }
            event = parser.next()
        }
        return result
    }

    private fun parseWorksheet(
        sheetName: String,
        bytes: ByteArray,
        sharedStrings: List<String>,
        styleBook: StyleBook?,
        date1904: Boolean
    ): JSONObject {
        val rows = ArrayList<MutableList<String>>()
        val rowStyles = ArrayList<MutableList<Int>>()
        val rowHeights = ArrayList<Int>()
        val hiddenRows = HashSet<Int>()
        val colWidthsMap = HashMap<Int, Int>()
        val hiddenCols = HashSet<Int>()
        val merges = ArrayList<MergeRange>()

        var freezeRows = -1
        var freezeCols = -1
        var maxColCount = 0
        var truncated = false
        var defaultRowHeightPx = 0

        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var currentRow: MutableList<String>? = null
        var currentStyleRow: MutableList<Int>? = null
        var currentRowIdx = -1
        var currentColIdx = -1
        var currentCellType = ""
        var currentCellStyle = -1
        var inV = false
        var inIs = false
        var inT = false
        var skipRow = false
        val cellText = StringBuilder()

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            when (event) {
                XmlPullParser.START_TAG -> {
                    val tag = localName(parser.name)
                    when (tag) {
                        "sheetFormatPr" -> {
                            val dHt = parser.getAttributeValue(null, "defaultRowHeight")?.toDoubleOrNull()
                            if (dHt != null && dHt > 0.0) {
                                defaultRowHeightPx = (dHt * 1.333).roundToInt().coerceIn(20, 120)
                            }
                        }
                        "pane" -> {
                            val state = parser.getAttributeValue(null, "state") ?: ""
                            if (state == "frozen" || state == "frozenSplit") {
                                val ySplit = parser.getAttributeValue(null, "ySplit")?.toDoubleOrNull()?.roundToInt()
                                val xSplit = parser.getAttributeValue(null, "xSplit")?.toDoubleOrNull()?.roundToInt()
                                if (ySplit != null && ySplit in 0..3) freezeRows = ySplit
                                if (xSplit != null && xSplit in 0..3) freezeCols = xSplit
                            }
                        }
                        "col" -> {
                            val minC = (parser.getAttributeValue(null, "min")?.toIntOrNull() ?: 1) - 1
                            val maxC = (parser.getAttributeValue(null, "max")?.toIntOrNull() ?: (minC + 1)) - 1
                            val widthChars = parser.getAttributeValue(null, "width")?.toDoubleOrNull()
                            val hidden = parser.getAttributeValue(null, "hidden")
                            val isHidden = hidden == "1" || hidden.equals("true", ignoreCase = true)
                            if (minC in 0 until MAX_COLS) {
                                val safeMax = maxC.coerceAtMost(MAX_COLS - 1)
                                for (c in minC..safeMax) {
                                    if (isHidden) {
                                        hiddenCols.add(c)
                                    } else if (widthChars != null && widthChars > 0.0) {
                                        colWidthsMap[c] = (widthChars * 7.2 + 12.0).roundToInt().coerceIn(32, 420)
                                    }
                                }
                            }
                        }
                        "row" -> {
                            val rAttr = parser.getAttributeValue(null, "r")?.toIntOrNull()
                            val targetRowIdx = if (rAttr != null && rAttr >= 1) rAttr - 1 else rows.size
                            if (targetRowIdx >= MAX_ROWS) {
                                truncated = true
                                skipRow = true
                                currentRow = null
                                currentStyleRow = null
                            } else {
                                // Pertahankan posisi baris kosong agar nomor baris & merge cells sesuai file asli
                                while (rows.size < targetRowIdx) {
                                    rows.add(ArrayList())
                                    rowStyles.add(ArrayList())
                                    rowHeights.add(defaultRowHeightPx)
                                }
                                skipRow = false
                                currentRowIdx = targetRowIdx
                                currentRow = ArrayList()
                                currentStyleRow = ArrayList()
                                currentColIdx = -1

                                val htPt = parser.getAttributeValue(null, "ht")?.toDoubleOrNull()
                                val htPx = if (htPt != null && htPt > 0.0) {
                                    (htPt * 1.333).roundToInt().coerceIn(18, 280)
                                } else {
                                    defaultRowHeightPx
                                }
                                rowHeights.add(htPx)

                                val rHidden = parser.getAttributeValue(null, "hidden")
                                if (rHidden == "1" || rHidden.equals("true", ignoreCase = true)) {
                                    hiddenRows.add(targetRowIdx)
                                }
                            }
                        }
                        "c" -> if (!skipRow && currentRow != null) {
                            val ref = parser.getAttributeValue(null, "r") ?: ""
                            currentColIdx = parseColumnIndex(ref, currentColIdx + 1)
                            currentCellType = parser.getAttributeValue(null, "t") ?: ""
                            currentCellStyle = parser.getAttributeValue(null, "s")?.toIntOrNull() ?: -1
                            cellText.setLength(0)
                        }
                        "v" -> if (!skipRow) inV = true
                        "is" -> if (!skipRow) inIs = true
                        "t" -> if (!skipRow && inIs) inT = true
                        "mergeCell" -> {
                            val ref = parser.getAttributeValue(null, "ref") ?: ""
                            parseMergeRange(ref)?.let { range ->
                                if (range.r1 < MAX_ROWS && range.c1 < MAX_COLS) {
                                    merges.add(
                                        MergeRange(
                                            range.r1,
                                            range.c1,
                                            range.r2.coerceAtMost(MAX_ROWS - 1),
                                            range.c2.coerceAtMost(MAX_COLS - 1)
                                        )
                                    )
                                    if (range.c2 + 1 > maxColCount && range.c2 < MAX_COLS) {
                                        maxColCount = range.c2 + 1
                                    }
                                }
                            }
                        }
                    }
                }
                XmlPullParser.TEXT -> {
                    if (!skipRow && (inV || (inIs && inT))) {
                        cellText.append(parser.text)
                    }
                }
                XmlPullParser.END_TAG -> {
                    val tag = localName(parser.name)
                    when (tag) {
                        "v" -> inV = false
                        "t" -> inT = false
                        "is" -> inIs = false
                        "c" -> {
                            val row = currentRow
                            val sRow = currentStyleRow
                            if (!skipRow && row != null && sRow != null && currentColIdx in 0 until MAX_COLS) {
                                val raw = cellText.toString()
                                val value = when (currentCellType) {
                                    "s" -> {
                                        val idx = raw.trim().toIntOrNull()
                                        if (idx != null && idx in sharedStrings.indices) sharedStrings[idx] else raw
                                    }
                                    "b" -> if (raw.trim() == "1") "TRUE" else "FALSE"
                                    "str", "inlineStr", "e" -> raw
                                    else -> formatExcelNumeric(raw, currentCellStyle, styleBook, date1904)
                                }
                                while (row.size <= currentColIdx) {
                                    row.add("")
                                    sRow.add(-1)
                                }
                                row[currentColIdx] = value
                                sRow[currentColIdx] = currentCellStyle
                                if (currentColIdx + 1 > maxColCount) {
                                    maxColCount = currentColIdx + 1
                                }
                            }
                        }
                        "row" -> {
                            val row = currentRow
                            val sRow = currentStyleRow
                            if (!skipRow && row != null && sRow != null) {
                                if (currentRowIdx == rows.size) {
                                    rows.add(row)
                                    rowStyles.add(sRow)
                                }
                            }
                            currentRow = null
                            currentStyleRow = null
                            skipRow = false
                        }
                    }
                }
            }
            event = parser.next()
        }

        // Petakan styleId yang benar-benar terpakai di sheet ini agar JSON tetap ringkas
        val sheetStyleMap = HashMap<Int, Int>()
        val usedStylesJson = JSONArray()
        val hasStyles = styleBook != null

        val rowsJson = JSONArray()
        val stylesIdxJson = JSONArray()
        for (rIdx in rows.indices) {
            val row = rows[rIdx]
            val sRow = if (rIdx < rowStyles.size) rowStyles[rIdx] else emptyList()
            val arr = JSONArray()
            val sArr = JSONArray()
            var anyStyleInRow = false
            for (c in 0 until maxColCount) {
                arr.put(if (c < row.size) row[c] else "")
                val rawStyleId = if (hasStyles && c < sRow.size) sRow[c] else -1
                val compactId = if (rawStyleId >= 0 && styleBook != null) {
                    sheetStyleMap[rawStyleId] ?: run {
                        val sObj = styleBook.toStyleJson(rawStyleId)
                        if (sObj != null && sObj.length() > 0) {
                            val nextId = usedStylesJson.length()
                            usedStylesJson.put(sObj)
                            sheetStyleMap[rawStyleId] = nextId
                            nextId
                        } else {
                            sheetStyleMap[rawStyleId] = -1
                            -1
                        }
                    }
                } else {
                    -1
                }
                if (compactId >= 0) anyStyleInRow = true
                sArr.put(compactId)
            }
            rowsJson.put(arr)
            stylesIdxJson.put(if (anyStyleInRow) sArr else JSONObject.NULL)
        }

        val colWidthsJson = JSONArray()
        for (c in 0 until maxColCount) {
            val w = if (c in hiddenCols) -1 else (colWidthsMap[c] ?: 0)
            colWidthsJson.put(w)
        }

        val rowHeightsJson = JSONArray()
        for (r in rows.indices) {
            val h = if (r in hiddenRows) -1 else (if (r < rowHeights.size) rowHeights[r] else defaultRowHeightPx)
            rowHeightsJson.put(h)
        }

        val mergesJson = JSONArray()
        for (m in merges) {
            if (m.r1 < rows.size && m.c1 < maxColCount) {
                val safeR2 = m.r2.coerceAtMost((rows.size - 1).coerceAtLeast(m.r1))
                val safeC2 = m.c2.coerceAtMost((maxColCount - 1).coerceAtLeast(m.c1))
                if (safeR2 > m.r1 || safeC2 > m.c1) {
                    mergesJson.put(JSONArray().put(m.r1).put(m.c1).put(safeR2).put(safeC2))
                }
            }
        }

        return JSONObject().apply {
            put("name", sheetName)
            put("rowCount", rows.size)
            put("colCount", maxColCount)
            put("truncated", truncated)
            put("hasStyles", hasStyles && usedStylesJson.length() > 0)
            put("rows", rowsJson)
            if (usedStylesJson.length() > 0) {
                put("styles", usedStylesJson)
                put("cellStyles", stylesIdxJson)
            }
            if (colWidthsMap.isNotEmpty() || hiddenCols.isNotEmpty()) {
                put("colWidths", colWidthsJson)
            }
            if (rowHeights.any { it > 0 } || hiddenRows.isNotEmpty()) {
                put("rowHeights", rowHeightsJson)
            }
            if (mergesJson.length() > 0) {
                put("merges", mergesJson)
            }
            if (freezeRows >= 0) put("fileFreezeRows", freezeRows)
            if (freezeCols >= 0) put("fileFreezeCols", freezeCols)
        }
    }

    private fun formatExcelNumeric(
        raw: String,
        styleIdx: Int,
        styleBook: StyleBook?,
        date1904: Boolean
    ): String {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return raw
        val num = trimmed.toDoubleOrNull() ?: return raw

        val xf = if (styleBook != null && styleIdx >= 0) styleBook.getXf(styleIdx) else null
        val fmtCode = if (xf != null && styleBook != null) styleBook.getFormatCode(xf.numFmtId) else "General"
        val cleanFmt = stripFormatMetadata(fmtCode.split(';').firstOrNull() ?: fmtCode)

        if (xf != null && isExcelDateFormat(xf.numFmtId, cleanFmt)) {
            return formatSerialDate(num, cleanFmt, date1904)
        }

        if (cleanFmt.contains('%')) {
            val decCount = countDecimals(cleanFmt)
            val pct = num * 100.0
            val pattern = buildDecimalPattern(false, decCount)
            return "${formatWithPattern(pct, pattern)}%"
        }

        if (cleanFmt != "General" && cleanFmt != "@" && (cleanFmt.contains('0') || cleanFmt.contains('#'))) {
            val useGrouping = cleanFmt.contains(',')
            val decCount = countDecimals(cleanFmt)
            val currencyPrefix = extractCurrencyPrefix(cleanFmt)
            val absNum = abs(num)
            val isNegative = num < 0
            val formatted = formatWithPattern(absNum, buildDecimalPattern(useGrouping, decCount))
            val negativeParen = fmtCode.contains(";(") || fmtCode.contains(";[Red](")
            return when {
                isNegative && negativeParen -> "($currencyPrefix$formatted)"
                isNegative -> "-$currencyPrefix$formatted"
                else -> "$currencyPrefix$formatted"
            }
        }

        // Format General: bersihkan notasi ilmiah untuk bilangan besar & hilangkan .0 yang tidak perlu
        return try {
            val bd = BigDecimal.valueOf(num).stripTrailingZeros()
            val plain = bd.toPlainString()
            if (plain.length > 18) trimmed else plain
        } catch (_: Exception) {
            raw
        }
    }

    private fun stripFormatMetadata(code: String): String {
        // Hilangkan kondisi warna/bahasa dalam kurung siku kecuali [h] untuk durasi jam
        return code
            .replace(Regex("\\[\\$([^\\]-]+)[^\\]]*\\]"), "$1")
            .replace(Regex("\\[(?!h\\]|m\\]|s\\])[^\\]]*\\]", RegexOption.IGNORE_CASE), "")
            .replace("\"", "")
            .replace("\\", "")
            .replace("_)", "")
            .replace("_ ", "")
            .replace("_(", "")
            .trim()
    }

    private fun isExcelDateFormat(numFmtId: Int, cleanFmt: String): Boolean {
        if (numFmtId in 14..22 || numFmtId in 45..47) return true
        val lower = cleanFmt.lowercase(Locale.ROOT)
        if (lower == "general" || lower == "@") return false
        val stripped = lower.replace(Regex("[^a-z]"), "")
        return stripped.isNotEmpty() &&
            (stripped.contains('y') || stripped.contains('d') || stripped.contains('h') || stripped.contains('s') ||
                (stripped.contains('m') && !cleanFmt.contains('0') && !cleanFmt.contains('#')))
    }

    private fun formatSerialDate(serial: Double, cleanFmt: String, date1904: Boolean): String {
        val lower = cleanFmt.lowercase(Locale.ROOT)
        val hasDate = lower.contains('y') || lower.contains('d') || (lower.contains('m') && !lower.contains(':'))
        val hasTime = lower.contains('h') || lower.contains(':') || (lower.contains('s') && !hasDate)

        var days = Math.floor(serial).toInt()
        val frac = serial - Math.floor(serial)
        var totalSeconds = (frac * 86400.0).roundToInt()
        if (totalSeconds >= 86400) {
            totalSeconds -= 86400
            days += 1
        }
        val hour = (totalSeconds / 3600).coerceIn(0, 23)
        val minute = ((totalSeconds % 3600) / 60).coerceIn(0, 59)
        val second = (totalSeconds % 60).coerceIn(0, 59)

        if (!hasDate && hasTime) {
            return if (lower.contains("am/pm") || lower.contains("a/p")) {
                val h12 = if (hour % 12 == 0) 12 else hour % 12
                val suffix = if (hour < 12) "AM" else "PM"
                if (lower.contains('s')) String.format(Locale.ROOT, "%d:%02d:%02d %s", h12, minute, second, suffix)
                else String.format(Locale.ROOT, "%d:%02d %s", h12, minute, suffix)
            } else {
                if (lower.contains('s')) String.format(Locale.ROOT, "%02d:%02d:%02d", hour, minute, second)
                else String.format(Locale.ROOT, "%02d:%02d", hour, minute)
            }
        }

        val cal = GregorianCalendar(TimeZone.getTimeZone("UTC"))
        cal.clear()
        if (date1904) {
            cal.set(1904, Calendar.JANUARY, 1)
            cal.add(Calendar.DATE, days)
        } else {
            cal.set(1899, Calendar.DECEMBER, 31)
            // Bug tahun kabisat Lotus 1-2-3 di Excel 1900 system
            val adjusted = if (days >= 60) days - 1 else days
            cal.add(Calendar.DATE, adjusted)
        }

        val dd = cal.get(Calendar.DAY_OF_MONTH)
        val mm = cal.get(Calendar.MONTH) + 1
        val yyyy = cal.get(Calendar.YEAR)
        val yy = yyyy % 100
        val monthsShort = arrayOf("Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des")
        val mShort = monthsShort[(mm - 1).coerceIn(0, 11)]

        val datePart = when {
            lower.contains("mmm") && !lower.contains("yyyy") && !lower.contains("yy") ->
                String.format(Locale.ROOT, "%d %s", dd, mShort)
            lower.contains("mmm") && lower.contains("yyyy") ->
                String.format(Locale.ROOT, "%02d %s %04d", dd, mShort, yyyy)
            lower.contains("mmm") ->
                String.format(Locale.ROOT, "%02d %s %02d", dd, mShort, yy)
            lower.contains("yyyy-mm-dd") ->
                String.format(Locale.ROOT, "%04d-%02d-%02d", yyyy, mm, dd)
            lower.startsWith("m/d") || lower.startsWith("mm/dd") ->
                String.format(Locale.ROOT, "%02d/%02d/%04d", mm, dd, yyyy)
            else ->
                String.format(Locale.ROOT, "%02d/%02d/%04d", dd, mm, yyyy)
        }

        return if (hasTime) {
            "$datePart ${String.format(Locale.ROOT, "%02d:%02d", hour, minute)}"
        } else {
            datePart
        }
    }

    private fun countDecimals(cleanFmt: String): Int {
        val dot = cleanFmt.indexOf('.')
        if (dot < 0) return 0
        var count = 0
        for (i in dot + 1 until cleanFmt.length) {
            val ch = cleanFmt[i]
            if (ch == '0' || ch == '#' || ch == '?') count++ else break
        }
        return count.coerceIn(0, 6)
    }

    private fun buildDecimalPattern(useGrouping: Boolean, decimals: Int): String {
        val base = if (useGrouping) "#,##0" else "0"
        return if (decimals > 0) base + "." + "0".repeat(decimals) else base
    }

    private fun formatWithPattern(value: Double, pattern: String): String {
        return try {
            val bd = BigDecimal.valueOf(value).setScale(countDecimals(pattern), RoundingMode.HALF_UP)
            val symbols = DecimalFormatSymbols(Locale.US)
            DecimalFormat(pattern, symbols).format(bd)
        } catch (_: Exception) {
            value.toString()
        }
    }

    private fun extractCurrencyPrefix(cleanFmt: String): String {
        return when {
            cleanFmt.contains("Rp", ignoreCase = true) -> "Rp "
            cleanFmt.contains("IDR", ignoreCase = true) -> "IDR "
            cleanFmt.contains("$") -> "$"
            cleanFmt.contains("€") -> "€"
            cleanFmt.contains("£") -> "£"
            cleanFmt.contains("¥") -> "¥"
            else -> ""
        }
    }

    private fun parseMergeRange(ref: String): MergeRange? {
        val parts = ref.split(':')
        if (parts.size != 2) return null
        val start = parseCellRef(parts[0].trim()) ?: return null
        val end = parseCellRef(parts[1].trim()) ?: return null
        val r1 = min(start.first, end.first)
        val c1 = min(start.second, end.second)
        val r2 = max(start.first, end.first)
        val c2 = max(start.second, end.second)
        return MergeRange(r1, c1, r2, c2)
    }

    private fun parseCellRef(cellRef: String): Pair<Int, Int>? {
        var col = 0
        var hasCol = false
        var rowStart = -1
        for (i in cellRef.indices) {
            val ch = cellRef[i]
            if (ch in 'A'..'Z') {
                col = col * 26 + (ch - 'A' + 1)
                hasCol = true
            } else if (ch in 'a'..'z') {
                col = col * 26 + (ch - 'a' + 1)
                hasCol = true
            } else if (ch in '0'..'9') {
                rowStart = i
                break
            }
        }
        if (!hasCol || rowStart < 0) return null
        val rowNum = cellRef.substring(rowStart).toIntOrNull() ?: return null
        return Pair((rowNum - 1).coerceAtLeast(0), (col - 1).coerceAtLeast(0))
    }

    private fun parseDelimited(
        stream: InputStream,
        fileName: String,
        forceTab: Boolean
    ): JSONObject {
        val rawText = stream.bufferedReader(Charsets.UTF_8).readText().removePrefix("\uFEFF")
        val delimiter = if (forceTab) '\t' else detectDelimiter(rawText)
        val rows = ArrayList<MutableList<String>>()
        var maxCols = 0
        var truncated = false

        var currentRow = ArrayList<String>()
        val field = StringBuilder()
        var inQuotes = false
        var i = 0
        val len = rawText.length

        while (i < len) {
            val ch = rawText[i]
            if (inQuotes) {
                if (ch == '"') {
                    if (i + 1 < len && rawText[i + 1] == '"') {
                        field.append('"')
                        i += 2
                        continue
                    } else {
                        inQuotes = false
                    }
                } else {
                    field.append(ch)
                }
            } else {
                when (ch) {
                    '"' -> inQuotes = true
                    delimiter -> {
                        if (currentRow.size < MAX_COLS) currentRow.add(field.toString())
                        field.setLength(0)
                    }
                    '\r', '\n' -> {
                        if (ch == '\r' && i + 1 < len && rawText[i + 1] == '\n') i++
                        if (currentRow.size < MAX_COLS) currentRow.add(field.toString())
                        field.setLength(0)
                        if (rows.size >= MAX_ROWS) {
                            truncated = true
                            break
                        }
                        if (currentRow.any { it.isNotEmpty() } || rows.isNotEmpty()) {
                            rows.add(currentRow)
                            if (currentRow.size > maxCols) maxCols = currentRow.size
                        }
                        currentRow = ArrayList()
                    }
                    else -> field.append(ch)
                }
            }
            i++
        }

        if (!truncated && (field.isNotEmpty() || currentRow.isNotEmpty())) {
            if (currentRow.size < MAX_COLS) currentRow.add(field.toString())
            rows.add(currentRow)
            if (currentRow.size > maxCols) maxCols = currentRow.size
        }

        val rowsJson = JSONArray()
        for (row in rows) {
            val arr = JSONArray()
            for (c in 0 until maxCols) {
                arr.put(if (c < row.size) row[c] else "")
            }
            rowsJson.put(arr)
        }

        val sheet = JSONObject().apply {
            put("name", "Data")
            put("rowCount", rows.size)
            put("colCount", maxCols)
            put("truncated", truncated)
            put("hasStyles", false)
            put("rows", rowsJson)
        }

        return JSONObject().apply {
            put("fileName", fileName)
            put("sheets", JSONArray().put(sheet))
        }
    }

    private fun detectDelimiter(text: String): Char {
        val firstLine = text.lineSequence().firstOrNull { it.isNotBlank() } ?: return ','
        val tabs = firstLine.count { it == '\t' }
        val semis = firstLine.count { it == ';' }
        val commas = firstLine.count { it == ',' }
        return when {
            tabs > semis && tabs > commas -> '\t'
            semis > commas -> ';'
            else -> ','
        }
    }

    private fun normalizeSheetPath(rawTarget: String): String {
        val cleaned = rawTarget.replace('\\', '/').trimStart('/')
        val resolved = when {
            cleaned.startsWith("xl/") -> cleaned
            cleaned.startsWith("../") -> "xl/" + cleaned.removePrefix("../")
            else -> "xl/$cleaned"
        }
        val parts = ArrayList<String>()
        for (seg in resolved.split('/')) {
            when (seg) {
                "", "." -> {}
                ".." -> if (parts.isNotEmpty()) parts.removeAt(parts.lastIndex)
                else -> parts.add(seg)
            }
        }
        return parts.joinToString("/")
    }

    private fun parseColumnIndex(cellRef: String, fallback: Int): Int {
        if (cellRef.isEmpty()) return fallback
        var col = 0
        var found = false
        for (ch in cellRef) {
            if (ch in 'A'..'Z') {
                col = col * 26 + (ch - 'A' + 1)
                found = true
            } else if (ch in 'a'..'z') {
                col = col * 26 + (ch - 'a' + 1)
                found = true
            } else {
                break
            }
        }
        return if (found) col - 1 else fallback
    }

    private fun localName(rawName: String?): String {
        if (rawName == null) return ""
        val idx = rawName.indexOf(':')
        return if (idx >= 0) rawName.substring(idx + 1) else rawName
    }

    private fun findAttrByLocalName(parser: XmlPullParser, targetLocal: String): String? {
        for (i in 0 until parser.attributeCount) {
            if (localName(parser.getAttributeName(i)) == targetLocal) {
                return parser.getAttributeValue(i)
            }
        }
        return null
    }

    private fun readLimited(stream: InputStream, maxBytes: Int): ByteArray {
        val out = ByteArrayOutputStream()
        val buf = ByteArray(8192)
        var total = 0
        while (true) {
            val read = stream.read(buf)
            if (read <= 0) break
            total += read
            if (total > maxBytes) {
                throw IllegalArgumentException("File terlalu besar untuk dibuka (maks. 16 MB).")
            }
            out.write(buf, 0, read)
        }
        return out.toByteArray()
    }
}
