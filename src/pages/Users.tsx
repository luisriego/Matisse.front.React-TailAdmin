import { type ReactElement } from "react";
import PageMeta from "../components/common/PageMeta";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import Badge from "../components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import { useUsers } from "../hooks/useUsers";
import type { User } from "../types/userApi";
import styles from "./Users.module.scss";

export default function Users() {
  const { users, isLoading, error } = useUsers();

  const renderUserRow = (user: User): ReactElement => (
    <TableRow key={user.id}>
      <TableCell className={`${styles.cell} ${styles.colUser}`}>
        <span className={styles.cellName}>
          {user.name} {user.lastName}
        </span>
        <span className={styles.cellEmail}>{user.email}</span>
      </TableCell>
      <TableCell
        className={`${styles.cell} ${styles.colUnit} ${styles.cellMuted}`}
      >
        {user.residentUnit?.unit || "—"}
      </TableCell>
      <TableCell className={`${styles.cell} ${styles.colStatus}`}>
        <Badge size="sm" color={user.isActive ? "success" : "error"}>
          {user.isActive ? "Active" : "Inactive"}
        </Badge>
      </TableCell>
    </TableRow>
  );

  return (
    <>
      <PageMeta
        title="Usuários | Matisse"
        description="Página de listagem de usuários"
      />
      <PageBreadcrumb pageTitle="Usuários" />
      <div className={styles.page}>
        <ComponentCard title="Todos os Usuários">
          {isLoading ? (
            <p className={styles.status}>Carregando...</p>
          ) : error ? (
            <p className={`${styles.status} ${styles.statusError}`}>
              {error.message}
            </p>
          ) : users.length === 0 ? (
            <p className={`${styles.status} ${styles.statusMuted}`}>
              Nenhum usuário.
            </p>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableScroll}>
                <Table className={styles.table}>
                  <TableHeader>
                    <TableRow className={styles.headerRow}>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colUser}`}
                      >
                        User
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colUnit}`}
                      >
                        Unit
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colStatus}`}
                      >
                        Status
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className={styles.body}>
                    {users.map(renderUserRow)}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </ComponentCard>
      </div>
    </>
  );
}