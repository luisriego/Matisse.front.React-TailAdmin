import React from 'react';
import { useNotification } from '../../context/NotificationContext';
import Alert from '../ui/alert/Alert';
import styles from './NotificationContainer.module.scss';

const NotificationContainer: React.FC = () => {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className={styles.container}>
      <div className={styles.list}>
        {notifications.map(notification => (
          <Alert
            key={notification.id}
            variant={notification.type}
            title={notification.type.charAt(0).toUpperCase() + notification.type.slice(1)}
            message={notification.message}
            onClose={() => removeNotification(notification.id)}
            showLink={false}
          />
        ))}
      </div>
    </div>
  );
};

export default NotificationContainer;
