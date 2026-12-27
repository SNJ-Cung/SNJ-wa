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
import java.util.Locale
import java.util.zip.ZipInputStream

/**
 * Parser offline ringan untuk file .xlsx, .csv, dan .tsv tanpa dependensi berat.
 * Menggunakan ZipInputStream + XmlPullParser bawaan Android.
 */
object ExcelParser {

    private const val MAX_ENTRY_BYTES = 16 * 1024 * 1024
    private const val MAX_ROWS = 3000
    private const val MAX_COLS = 80

    data class ParseResult(
        val fileName: String,
        val json: String
    )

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
                // Fallback: deteksi header ZIP (.xlsx) vs teks biasa (.csv)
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

        val sharedStrings = entries["xl/sharedStrings.xml"]?.let { parseSharedStrings(it) } ?: emptyList()
        val relMap = entries["xl/_rels/workbook.xml.rels"]?.let { parseRelationships(it) } ?: emptyMap()
        val sheetDefs = parseWorkbookSheets(entries["xl/workbook.xml"]!!)

        val sheetsJson = JSONArray()
        for ((index, def) in sheetDefs.withIndex()) {
            val rawTarget = relMap[def.relId] ?: "worksheets/sheet${index + 1}.xml"
            val targetPath = normalizeSheetPath(rawTarget)
            val sheetBytes = entries[targetPath] ?: continue
            val parsedSheet = parseWorksheet(def.name, sheetBytes, sharedStrings)
            sheetsJson.put(parsedSheet)
        }

        if (sheetsJson.length() == 0) {
            // Fallback jika relId tidak cocok: baca semua sheet XML secara urut
            val fallbackKeys = entries.keys
                .filter { it.startsWith("xl/worksheets/") && it.endsWith(".xml") }
                .sorted()
            for ((i, key) in fallbackKeys.withIndex()) {
                entries[key]?.let { sheetsJson.put(parseWorksheet("Sheet ${i + 1}", it, sharedStrings)) }
            }
        }

        return JSONObject().apply {
            put("fileName", fileName)
            put("sheets", sheetsJson)
        }
    }

    private data class SheetDef(val name: String, val relId: String)

    private fun parseWorkbookSheets(bytes: ByteArray): List<SheetDef> {
        val list = ArrayList<SheetDef>()
        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            if (event == XmlPullParser.START_TAG && localName(parser.name) == "sheet") {
                val name = parser.getAttributeValue(null, "name") ?: "Sheet ${list.size + 1}"
                val relId = parser.getAttributeValue(null, "r:id")
                    ?: findAttrByLocalName(parser, "id")
                    ?: ""
                list.add(SheetDef(name, relId))
            }
            event = parser.next()
        }
        return list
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

    private fun parseSharedStrings(bytes: ByteArray): List<String> {
        val result = ArrayList<String>()
        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var inSi = false
        var inT = false
        val current = StringBuilder()

        var event = parser.eventType
        while (event != XmlPullParser.END_DOCUMENT) {
            when (event) {
                XmlPullParser.START_TAG -> {
                    val tag = localName(parser.name)
                    if (tag == "si") {
                        inSi = true
                        current.setLength(0)
                    } else if (inSi && tag == "t") {
                        inT = true
                    }
                }
                XmlPullParser.TEXT -> {
                    if (inSi && inT) current.append(parser.text)
                }
                XmlPullParser.END_TAG -> {
                    val tag = localName(parser.name)
                    if (tag == "t") {
                        inT = false
                    } else if (tag == "si") {
                        result.add(current.toString())
                        inSi = false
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
        sharedStrings: List<String>
    ): JSONObject {
        val rows = ArrayList<MutableList<String>>()
        var maxColCount = 0
        var truncated = false

        val parser = Xml.newPullParser()
        parser.setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
        parser.setInput(ByteArrayInputStream(bytes), "UTF-8")

        var currentRow: MutableList<String>? = null
        var currentColIdx = -1
        var currentCellType = ""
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
                        "row" -> {
                            if (rows.size >= MAX_ROWS) {
                                truncated = true
                                skipRow = true
                                currentRow = null
                            } else {
                                skipRow = false
                                currentRow = ArrayList()
                                currentColIdx = -1
                            }
                        }
                        "c" -> if (!skipRow && currentRow != null) {
                            val ref = parser.getAttributeValue(null, "r") ?: ""
                            currentColIdx = parseColumnIndex(ref, currentColIdx + 1)
                            currentCellType = parser.getAttributeValue(null, "t") ?: ""
                            cellText.setLength(0)
                        }
                        "v" -> if (!skipRow) inV = true
                        "is" -> if (!skipRow) inIs = true
                        "t" -> if (!skipRow && inIs) inT = true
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
                            if (!skipRow && row != null && currentColIdx in 0 until MAX_COLS) {
                                val raw = cellText.toString()
                                val value = when (currentCellType) {
                                    "s" -> {
                                        val idx = raw.trim().toIntOrNull()
                                        if (idx != null && idx in sharedStrings.indices) sharedStrings[idx] else raw
                                    }
                                    "b" -> if (raw.trim() == "1") "TRUE" else "FALSE"
                                    else -> raw
                                }
                                while (row.size <= currentColIdx) {
                                    row.add("")
                                }
                                row[currentColIdx] = value
                                if (currentColIdx + 1 > maxColCount) {
                                    maxColCount = currentColIdx + 1
                                }
                            }
                        }
                        "row" -> {
                            val row = currentRow
                            if (!skipRow && row != null) {
                                rows.add(row)
                            }
                            currentRow = null
                            skipRow = false
                        }
                    }
                }
            }
            event = parser.next()
        }

        val rowsJson = JSONArray()
        for (row in rows) {
            val arr = JSONArray()
            for (c in 0 until maxColCount) {
                arr.put(if (c < row.size) row[c] else "")
            }
            rowsJson.put(arr)
        }

        return JSONObject().apply {
            put("name", sheetName)
            put("rowCount", rows.size)
            put("colCount", maxColCount)
            put("truncated", truncated)
            put("rows", rowsJson)
        }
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
        return when {
            cleaned.startsWith("xl/") -> cleaned
            else -> "xl/$cleaned"
        }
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
