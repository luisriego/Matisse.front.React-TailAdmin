import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/modal';
import { User } from '../../types/user';
import styles from './EditUserModal.module.scss';

interface EditUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUserUpdate: () => void;
}

const EditUserModal: React.FC<EditUserModalProps> = ({ isOpen, onClose, user, onUserUpdate }) => {
  const [formData, setFormData] = useState<User | null>(user);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormData(user);
    setError(null);
  }, [user]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (formData) {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    const token = localStorage.getItem('token');
    if (!token) {
      setError('Sessão expirada. Faça login novamente.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const payload = {
      name: formData.name?.trim() || '',
      lastName: formData.lastName?.trim() || '',
      gender: formData.gender?.trim() || '',
      phoneNumber: formData.phoneNumber?.trim() || '',
    };

    try {
      const response = await fetch(`/api/v1/users/${formData.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 204) {
        const { residentUnit, ...userData } = { ...formData, ...payload };
        sessionStorage.setItem('user', JSON.stringify(userData));
        if (residentUnit) {
          sessionStorage.setItem('unit', JSON.stringify(residentUnit));
        }
        onUserUpdate();
        onClose();
      } else {
        const errorData = await response.json().catch(() => ({ message: 'Erro ao atualizar usuário' }));
        setError(errorData.message || 'Erro ao atualizar dados do usuário.');
      }
    } catch (err) {
      console.error('Error updating user:', err);
      setError('Erro de conexão ao atualizar usuário.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !formData) {
    return null;
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-3/4 max-w-[700px]">
      <div className={`no-scrollbar ${styles.modalBody}`}>
        <div className={styles.modalHeader}>
          <h4 className={styles.modalTitle}>Editar Informações Pessoais</h4>
          <p className={styles.modalSubtitle}>Atualize seus dados para manter seu perfil atualizado.</p>
        </div>
        {error && (
          <div className={styles.errorBanner}>
            {error}
          </div>
        )}
        <form className={styles.modalForm} onSubmit={handleSubmit}>
          <div className={`custom-scrollbar ${styles.scrollArea}`}>
            <div className={styles.sectionGap}>
              <h5 className={styles.sectionTitle}>Informações Pessoais</h5>
              <div className={styles.fieldGrid}>
                <div className={styles.gridField}>
                  <label className={styles.label}>Nome</label>
                  <div className={styles.fieldWrap}>
                    <input
                      className={styles.input}
                      type="text"
                      name="name"
                      value={formData.name || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className={styles.gridField}>
                  <label className={styles.label}>Sobrenome</label>
                  <div className={styles.fieldWrap}>
                    <input
                      className={styles.input}
                      type="text"
                      name="lastName"
                      value={formData.lastName || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className={styles.gridField}>
                  <label className={styles.label}>Telefone</label>
                  <div className={styles.fieldWrap}>
                    <input
                      className={styles.input}
                      type="text"
                      name="phoneNumber"
                      value={formData.phoneNumber || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className={styles.gridField}>
                  <label className={styles.label}>Gênero</label>
                  <div className={styles.fieldWrap}>
                    <input
                      className={styles.input}
                      type="text"
                      name="gender"
                      value={formData.gender || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={onClose} disabled={isSubmitting} className={styles.btnSecondary}>Fechar</button>
            <button type="submit" disabled={isSubmitting} className={styles.btnPrimary}>
              {isSubmitting ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default EditUserModal;