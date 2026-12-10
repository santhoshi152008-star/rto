package com.smartrto.util;

import javax.swing.JTable;
import javax.swing.table.TableModel;
import java.io.BufferedWriter;
import java.io.File;
import java.io.FileWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public final class CsvExportUtil {

    private CsvExportUtil() {}

    public static void exportTableToCsv(JTable table, File destination) throws IOException {
        TableModel model = table.getModel();
        try (BufferedWriter writer = new BufferedWriter(new FileWriter(destination, StandardCharsets.UTF_8))) {
            for (int col = 0; col < model.getColumnCount(); col++) {
                writer.write(escapeCsv(model.getColumnName(col)));
                if (col < model.getColumnCount() - 1) writer.write(',');
            }
            writer.newLine();

            for (int row = 0; row < model.getRowCount(); row++) {
                for (int col = 0; col < model.getColumnCount(); col++) {
                    Object val = model.getValueAt(row, col);
                    writer.write(escapeCsv(val == null ? "" : val.toString()));
                    if (col < model.getColumnCount() - 1) writer.write(',');
                }
                writer.newLine();
            }
        }
    }

    private static String escapeCsv(String value) {
        String escaped = value.replace("\"", "\"\"");
        if (escaped.contains(",") || escaped.contains("\"") || escaped.contains("\n")) {
            return "\"" + escaped + "\"";
        }
        return escaped;
    }
}
