const sortByKey = (items, key) => [...items].sort((a, b) => key(a).localeCompare(key(b)));

function foreignKeyKey(item) {
  return [item.column, item.referencedTable, item.referencedColumn, String(item.onDelete).toUpperCase()].join("|");
}

function indexKey(item) {
  return [item.name, item.columns.join(","), Boolean(item.unique)].join("|");
}

export function compareSchemaInventories(source, target, options = {}) {
  const allowedTargetOnlyColumns = new Set(options.allowedTargetOnlyColumns ?? []);
  const differences = [];
  const sourceTables = new Map((source.tables ?? []).map((table) => [table.name, table]));
  const targetTables = new Map((target.tables ?? []).map((table) => [table.name, table]));

  for (const [tableName, sourceTable] of sourceTables) {
    const targetTable = targetTables.get(tableName);
    if (!targetTable) {
      differences.push({ type: "missing_table", table: tableName });
      continue;
    }

    const sourceColumns = new Map((sourceTable.columns ?? []).map((column) => [column.name, column]));
    const targetColumns = new Map((targetTable.columns ?? []).map((column) => [column.name, column]));

    for (const [columnName, sourceColumn] of sourceColumns) {
      const targetColumn = targetColumns.get(columnName);
      if (!targetColumn) {
        differences.push({ type: "missing_column", table: tableName, name: columnName });
      } else if (sourceColumn.type && targetColumn.type && sourceColumn.type !== targetColumn.type) {
        differences.push({
          type: "column_type_mismatch",
          table: tableName,
          name: columnName,
          sourceType: sourceColumn.type,
          targetType: targetColumn.type
        });
      }
    }

    for (const columnName of targetColumns.keys()) {
      if (!sourceColumns.has(columnName) && !allowedTargetOnlyColumns.has(tableName + "." + columnName)) {
        differences.push({ type: "unexpected_target_column", table: tableName, name: columnName });
      }
    }

    const sourceForeignKeys = new Set((sourceTable.foreignKeys ?? []).map(foreignKeyKey));
    const targetForeignKeys = new Set((targetTable.foreignKeys ?? []).map(foreignKeyKey));
    for (const key of sourceForeignKeys) {
      if (!targetForeignKeys.has(key)) {
        differences.push({ type: "missing_foreign_key", table: tableName, name: key });
      }
    }
    for (const key of targetForeignKeys) {
      if (!sourceForeignKeys.has(key)) {
        differences.push({ type: "unexpected_target_foreign_key", table: tableName, name: key });
      }
    }

    const sourceIndexes = new Set((sourceTable.indexes ?? []).map(indexKey));
    const targetIndexes = new Set((targetTable.indexes ?? []).map(indexKey));
    for (const key of sourceIndexes) {
      if (!targetIndexes.has(key)) {
        differences.push({ type: "missing_index", table: tableName, name: key });
      }
    }
    for (const key of targetIndexes) {
      if (!sourceIndexes.has(key)) {
        differences.push({ type: "unexpected_target_index", table: tableName, name: key });
      }
    }
  }

  for (const tableName of targetTables.keys()) {
    if (!sourceTables.has(tableName)) {
      differences.push({ type: "unexpected_target_table", table: tableName });
    }
  }

  const orderedDifferences = sortByKey(differences, (item) =>
    [item.table ?? "", item.type, item.name ?? ""].join("|")
  );
  return { compatible: orderedDifferences.length === 0, differences: orderedDifferences };
}
