import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { Account } from '../../types/accountApi';
import styles from './EditAccountModal.module.scss';

interface EditAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: Account | null;
  onAccountUpdate: () => void;
}

const EditAccountModal: React.FC<EditAccountModalProps> = ({ isOpen, onClose, account, onAccountUpdate }) => {
  const [formData, setFormData] = useState<Account | null>(account);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    
    if (isOpen) {
      setFormData(account);
      setError(null);
    }
  }, [account, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (formData) {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    setIsLoading(true);
    setError(null);

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Token de autenticação não encontrado.');
      setIsLoading(false);
      return;
    }

    try {
      const { id, name, description } = formData;
      const response = await fetch(`/api/v1/accounts/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, description })
      });

      if (response.ok) {
        onAccountUpdate();
        onClose();
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.message || 'Ocorreu um erro ao atualizar a conta.');
        console.error('Error updating account:', errorData);
      }
    } catch (error) {
      setError('Falha na comunicação com o servidor. Tente novamente.');
      console.error('Error updating account:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !formData) {
    return null;
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-3/4 max-w-[700px]">
      <div className={`no-scrollbar ${styles.modalBody}`}>
        <div className={styles.modalHeader}>
          <h4 className={styles.modalTitle}>Editar Conta</h4>
          <p className={styles.modalSubtitle}>Atualize os dados da conta.</p>
        </div>
        <form className={styles.modalForm} onSubmit={handleSubmit}>
          <div className={`custom-scrollbar ${styles.scrollArea}`}>
            <div className={styles.sectionGap}>
              <h5 className={styles.sectionTitle}>Detalhes da Conta</h5>
              <div className={styles.fieldGrid}>
                <div className={styles.gridField}>
                  <label className={styles.fieldLabel}>Nome</label>
                  <input
                    className={`${styles.textControl} ${styles.inputHeight}`}
                    type="text"
                    name="name"
                    value={formData.name || ''}
                    onChange={handleChange}
                  />
                </div>
                <div className={styles.gridField}>
                  <label className={styles.fieldLabel}>Descrição</label>
                  <textarea
                    className={styles.textAreaControl}
                    name="description"
                    rows={4}
                    value={formData.description || ''}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          </div>
          {error && <p className={styles.errorText}>{error}</p>}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} className={styles.cancelBtn}>Fechar</button>
            <button type="submit" disabled={isLoading} className={styles.submitBtn}>
              {isLoading ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default EditAccountModal;