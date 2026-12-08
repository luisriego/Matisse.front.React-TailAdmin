import { useState, type ReactElement } from "react";
import PageMeta from "../components/common/PageMeta";
import PageBreadcrumb from "../components/common/PageBreadCrumb";
import ComponentCard from "../components/common/ComponentCard";
import Badge from "../components/ui/badge/Badge";
import Button from "../components/ui/button/Button";
import { PencilIcon } from "../icons";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import EditResidentUnitModal from "../components/modal/EditResidentUnitModal";
import BulkAddUnitsModal from "../components/modal/BulkAddUnitsModal";
import { useResidentUnits } from "../hooks/useResidentUnits";
import type { ResidentUnit } from "../types/residentUnit";
import styles from "./ResidentUnits.module.scss";

const ResidentUnits = () => {
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUnit, setSelectedUnit] = useState<ResidentUnit | null>(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const { residentUnits, isLoading, error, refreshResidentUnits } =
    useResidentUnits();

  const handleOpenEditModal = (unit: ResidentUnit) => {
    setSelectedUnit(unit);
    setIsEditModalOpen(true);
  };

  const renderUnitRow = (unit: ResidentUnit): ReactElement => (
    <TableRow key={unit.id}>
      <TableCell className={`${styles.cell} ${styles.colUnit}`}>
        {unit.unit}
      </TableCell>
      <TableCell
        className={`${styles.cell} ${styles.colFraction} ${styles.cellMuted}`}
      >
        {unit.idealFraction}
      </TableCell>
      <TableCell className={`${styles.cell} ${styles.colStatus}`}>
        <Badge size="sm" color={unit.isActive ? "success" : "error"}>
          {unit.isActive ? "Sim" : "Não"}
        </Badge>
      </TableCell>
      <TableCell
        className={`${styles.cell} ${styles.colRecipients} ${styles.cellMuted}`}
      >
        {(unit.notificationRecipients || []).map((r) => r.name).join(", ")}
      </TableCell>
      <TableCell className={`${styles.cell} ${styles.colActions}`}>
        <div className={styles.actionButtons}>
          <button
            type="button"
            onClick={() => handleOpenEditModal(unit)}
            className={`${styles.actionButton} ${styles.actionEdit}`}
            aria-label={`Editar ${unit.unit}`}
          >
            <PencilIcon />
          </button>
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <>
      <PageMeta
        title="Unidades Residenciais | Matisse"
        description="Página para visualização e gerenciamento de unidades residenciais"
      />
      <PageBreadcrumb pageTitle="Unidades Residenciais" />
      <div className={styles.page}>
        {!isLoading && residentUnits.length === 0 && (
          <div className={styles.bulkBar}>
            <Button size="sm" onClick={() => setIsBulkModalOpen(true)}>
              Configurar Edifício (Ações em Massa)
            </Button>
          </div>
        )}
        <ComponentCard title="Todas as Unidades Residenciais">
          {isLoading ? (
            <p className={styles.status}>Carregando unidades residenciais...</p>
          ) : error ? (
            <p className={`${styles.status} ${styles.statusError}`}>
              Falha ao carregar as unidades residenciais.
            </p>
          ) : residentUnits.length === 0 ? (
            <p className={`${styles.status} ${styles.statusMuted}`}>
              Nenhuma unidade residencial registrada ainda.
            </p>
          ) : (
            <div className={styles.tableCard}>
              <div className={styles.tableScroll}>
                <Table className={styles.table}>
                  <TableHeader>
                    <TableRow className={styles.headerRow}>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colUnit}`}
                      >
                        Unidade
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colFraction}`}
                      >
                        Fração Ideal
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colStatus}`}
                      >
                        Ativo
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colRecipients}`}
                      >
                        Destinatários
                      </TableCell>
                      <TableCell
                        isHeader
                        className={`${styles.headerCell} ${styles.colActions}`}
                      >
                        Ações
                      </TableCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody className={styles.body}>
                    {residentUnits.map(renderUnitRow)}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </ComponentCard>

        <EditResidentUnitModal
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          unit={selectedUnit}
          onUnitUpdate={refreshResidentUnits}
        />

        <BulkAddUnitsModal
          isOpen={isBulkModalOpen}
          onClose={() => setIsBulkModalOpen(false)}
          onUnitsAdded={refreshResidentUnits}
        />
      </div>
    </>
  );
};

export default ResidentUnits;