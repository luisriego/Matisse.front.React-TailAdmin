import styles from "./Avatar.module.scss";

interface AvatarProps {
  src: string;
  alt?: string;
  size?: "xsmall" | "small" | "medium" | "large" | "xlarge" | "xxlarge";
  status?: "online" | "offline" | "busy" | "none";
}

const sizeClass = {
  xsmall: styles.xsmall,
  small: styles.small,
  medium: styles.medium,
  large: styles.large,
  xlarge: styles.xlarge,
  xxlarge: styles.xxlarge,
};

const statusSizeClass = {
  xsmall: styles.statusXsmall,
  small: styles.statusSmall,
  medium: styles.statusMedium,
  large: styles.statusLarge,
  xlarge: styles.statusXlarge,
  xxlarge: styles.statusXxlarge,
};

const statusColorClass = {
  online: styles.statusOnline,
  offline: styles.statusOffline,
  busy: styles.statusBusy,
};

const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = "User Avatar",
  size = "medium",
  status = "none",
}) => {
  return (
    <div className={`${styles.avatar} ${sizeClass[size]}`}>
      <img src={src} alt={alt} className={styles.image} />

      {status !== "none" && (
        <span
          className={`${styles.status} ${statusSizeClass[size]} ${statusColorClass[status]}`}
        ></span>
      )}
    </div>
  );
};

export default Avatar;