import { useModal } from "../../hooks/useModal";
import { Modal } from "../ui/modal";
import Button from "../ui/button/Button";
import Input from "../form/input/InputField";
import Label from "../form/Label";
import styles from "./UserInfoCard.module.scss";

export default function UserInfoCard() {
  const { isOpen, openModal, closeModal } = useModal();
  const handleSave = () => {
    
    console.log("Saving changes...");
    closeModal();
  };
  return (
    <div className={styles.card}>
      <div className={styles.headerRow}>
        <div>
          <h4 className={styles.cardTitle}>
            Personal Information
          </h4>

          <div className={styles.infoGrid}>
            <div>
              <p className={styles.infoLabel}>
                First Name
              </p>
              <p className={styles.infoValue}>
                Musharof
              </p>
            </div>

            <div>
              <p className={styles.infoLabel}>
                Last Name
              </p>
              <p className={styles.infoValue}>
                Chowdhury
              </p>
            </div>

            <div>
              <p className={styles.infoLabel}>
                Email address
              </p>
              <p className={styles.infoValue}>
                randomuser@pimjo.com
              </p>
            </div>

            <div>
              <p className={styles.infoLabel}>
                Phone
              </p>
              <p className={styles.infoValue}>
                +09 363 398 46
              </p>
            </div>

            <div>
              <p className={styles.infoLabel}>
                Bio
              </p>
              <p className={styles.infoValue}>
                Team Manager
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={openModal}
          className={styles.editButton}
        >
          <svg
            className={styles.icon}
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M15.0911 2.78206C14.2125 1.90338 12.7878 1.90338 11.9092 2.78206L4.57524 10.116C4.26682 10.4244 4.0547 10.8158 3.96468 11.2426L3.31231 14.3352C3.25997 14.5833 3.33653 14.841 3.51583 15.0203C3.69512 15.1996 3.95286 15.2761 4.20096 15.2238L7.29355 14.5714C7.72031 14.4814 8.11172 14.2693 8.42013 13.9609L15.7541 6.62695C16.6327 5.74827 16.6327 4.32365 15.7541 3.44497L15.0911 2.78206ZM12.9698 3.84272C13.2627 3.54982 13.7376 3.54982 14.0305 3.84272L14.6934 4.50563C14.9863 4.79852 14.9863 5.2734 14.6934 5.56629L14.044 6.21573L12.3204 4.49215L12.9698 3.84272ZM11.2597 5.55281L5.6359 11.1766C5.53309 11.2794 5.46238 11.4099 5.43238 11.5522L5.01758 13.5185L6.98394 13.1037C7.1262 13.0737 7.25666 13.003 7.35947 12.9002L12.9833 7.27639L11.2597 5.55281Z"
              fill=""
            />
          </svg>
          Edit
        </button>
      </div>

      <Modal isOpen={isOpen} onClose={closeModal} className="max-w-[700px] m-4">
        <div className={`no-scrollbar ${styles.modalBody}`}>
          <div className={styles.modalHeader}>
            <h4 className={styles.modalTitle}>
              Edit Personal Information
            </h4>
            <p className={styles.modalSubtitle}>
              Update your details to keep your profile up-to-date.
            </p>
          </div>
          <form className={styles.modalForm}>
            <div className={`custom-scrollbar ${styles.scrollArea}`}>
              <div>
                <h5 className={styles.sectionTitle}>
                  Social Links
                </h5>

                <div className={styles.fieldGrid}>
                  <div>
                    <Label>Facebook</Label>
                    <Input
                      type="text"
                      value="https://www.facebook.com/PimjoHQ"
                    />
                  </div>

                  <div>
                    <Label>X.com</Label>
                    <Input type="text" value="https://x.com/PimjoHQ" />
                  </div>

                  <div>
                    <Label>Linkedin</Label>
                    <Input
                      type="text"
                      value="https://www.linkedin.com/company/pimjo"
                    />
                  </div>

                  <div>
                    <Label>Instagram</Label>
                    <Input type="text" value="https://instagram.com/PimjoHQ" />
                  </div>
                </div>
              </div>
              <div className={styles.sectionGap}>
                <h5 className={styles.sectionTitle}>
                  Personal Information
                </h5>

                <div className={styles.fieldGrid}>
                  <div className={styles.gridField}>
                    <Label>First Name</Label>
                    <Input type="text" value="Musharof" />
                  </div>

                  <div className={styles.gridField}>
                    <Label>Last Name</Label>
                    <Input type="text" value="Chowdhury" />
                  </div>

                  <div className={styles.gridField}>
                    <Label>Email Address</Label>
                    <Input type="text" value="randomuser@pimjo.com" />
                  </div>

                  <div className={styles.gridField}>
                    <Label>Phone</Label>
                    <Input type="text" value="+09 363 398 46" />
                  </div>

                  <div className={styles.gridFieldFull}>
                    <Label>Bio</Label>
                    <Input type="text" value="Team Manager" />
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.actions}>
              <Button size="sm" variant="outline" onClick={closeModal}>
                Close
              </Button>
              <Button size="sm" onClick={handleSave}>
                Save Changes
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
