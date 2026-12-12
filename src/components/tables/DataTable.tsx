import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";
import styles from "./DataTable.module.scss";

export interface ColumnDef<T> {
  header: string;
  cell: (row: T) => React.ReactNode;
  key: string;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  /** Tabela ocupa 100% do contentor (evita faixa vazia ao lado em painéis embutidos). */
  fullWidth?: boolean;
}

export default function DataTable<T extends { id: string | number }>({
  data,
  columns,
  fullWidth = false,
}: DataTableProps<T>) {
  return (
    <div
      className={`${styles.tableWrap} ${fullWidth ? styles.fullWidth : styles.clipped}`}
    >
      <div className={`${styles.scrollWrap} ${fullWidth ? styles.scrollFull : styles.scrollClip}`}>
        <Table
          className={
            fullWidth ? styles.tableFull : undefined
          }
        >
          <TableHeader className={styles.headerRow}>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  isHeader
                  className={`${styles.headerCell} ${column.className || ''}`}>
                  {column.header}
                </TableCell>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody className={styles.tableBody}>
            {data.map((row, index) => (
              <TableRow key={row.id ? String(row.id) : `row-${index}`}>
                {columns.map((column) => (
                  <TableCell key={`${row.id ? String(row.id) : `row-${index}`}-${column.key}`} className={`${styles.cell} ${column.className || ''}`}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
