import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { ResidentUnit, NotificationRecipient } from '../../types/user';
import styles from './EditUnitModal.module.scss';

interface EditUnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  unit: ResidentUnit | null;
  onUnitUpdate: () => void;
}

const EditUnitModal: React.FC<EditUnitModalProps> = ({ isOpen, onClose, unit, onUnitUpdate }) => {
  const [formData, setFormData] = useState<ResidentUnit | null>(unit);
  const [newRecipient, setNewRecipient] = useState<NotificationRecipient>({ name: '', email: '' });

  useEffect(() => {
    setFormData(unit);
  }, [unit]);

  const handleNewRecipientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewRecipient({ ...newRecipient, [e.target.name]: e.target.value });
  };

  const handleSaveRecipient = async (recipient: NotificationRecipient) => {
    if (!formData) return;

    const token = localStorage.getItem('token');
    if (!token) {
      console.error('No token found');
      return;
    }

    try {
      const response = await fetch(`/api/v1/resident-unit/${formData.id}/recipients`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(recipient)
      });

      if (response.ok) {
        const nextRecipients = [...(formData.notificationRecipients || []), recipient];
        const updatedUnit = { ...formData, notificationRecipients: nextRecipients };
        setFormData(updatedUnit);
        sessionStorage.setItem('unit', JSON.stringify(updatedUnit));
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Error updating unit recipients:', errorData);
      }
    } catch (error) {
      console.error('Error updating unit:', error);
    }
  };

  const handleAddRecipient = async () => {
    if (formData && newRecipient.name && newRecipient.email) {
      await handleSaveRecipient(newRecipient);
      setNewRecipient({ name: '', email: '' });
      onUnitUpdate(); 
    }
  };

  const handleRemoveRecipient = (recipientEmail: string) => {
    if (!formData) return;

    // Backend currently supports appending recipients; update client view & session storage
    const filtered = (formData.notificationRecipients || []).filter(
      (r) => r.email.toLowerCase() !== recipientEmail.toLowerCase()
    );
    const updatedUnit = { ...formData, notificationRecipients: filtered };
    setFormData(updatedUnit);
    sessionStorage.setItem('unit', JSON.stringify(updatedUnit));
    onUnitUpdate();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData || !unit) return;

    
    if (newRecipient.name && newRecipient.email) {
      await handleSaveRecipient(newRecipient);
      setNewRecipient({ name: '', email: '' });
    }

    const currentRecipients = (formData.notificationRecipients || []).map(r => r.email);

    const removePromises = (unit.notificationRecipients || [])
      .filter(r => !currentRecipients.includes(r.email))
      .map(recipient => handleRemoveRecipient(recipient.email));

    await Promise.all(removePromises);

    onUnitUpdate();
    onClose();
  };

  if (!isOpen || !formData) {
    return null;
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-3/4 max-w-[700px]">
      <div className={`no-scrollbar ${styles.modalBody}`}>
        <div className={styles.modalHeader}>
          <h4 className={styles.modalTitle}>Editar Informação da Unidade</h4>
          <p className={styles.modalSubtitle}>Atualize os destinatários de notificación.</p>
        </div>
        <form className={styles.modalForm} onSubmit={handleSubmit}>
          <div className={`custom-scrollbar ${styles.scrollArea}`}>
            <div className={styles.sectionGap}>
              <h5 className={styles.sectionHeading}>Destinatários de Notificación</h5>
              
              {}
              <div className={styles.recipientList}>
                {formData.notificationRecipients.map((recipient, index) => (
                  <div key={index} className={styles.recipientRow}>
                    <div>
                      <p className={styles.recipientName}>{recipient.name}</p>
                      <p className={styles.recipientEmail}>{recipient.email}</p>
                    </div>
                    <button type="button" onClick={() => handleRemoveRecipient(recipient.email)} className={styles.removeBtn}>
                      Remover
                    </button>
                  </div>
                ))}
              </div>

              {}
              <div className={styles.fieldGrid}>
                <div className={styles.colSpan2Full}>
                  <label className={styles.label}>Nome do Novo Destinatário</label>
                  <div className={styles.fieldWrap}>
                    <input
                      className={styles.field}
                      type="text"
                      name="name"
                      value={newRecipient.name}
                      onChange={handleNewRecipientChange}
                    />
                  </div>
                </div>
                <div className={styles.colSpan2Full}>
                  <label className={styles.label}>Email do Novo Destinatário</label>
                  <div className={styles.fieldWrap}>
                    <input
                      className={styles.field}
                      type="email"
                      name="email"
                      value={newRecipient.email}
                      onChange={handleNewRecipientChange}
                    />
                  </div>
                </div>
              </div>
              <button type="button" onClick={handleAddRecipient} className={styles.btnAdd}>
                Adicionar Destinatário
              </button>
            </div>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.btnSecondary}>Fechar</button>
            <button type="submit" className={styles.btnPrimary}>Salvar Alterações</button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default EditUnitModal;