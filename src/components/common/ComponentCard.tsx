import React from "react";
import styles from "./ComponentCard.module.scss";

interface ComponentCardProps {
  title: string;
  children?: React.ReactNode;
  /** Legacy escape hatch: raw class string appended to the module styles. */
  className?: string;
  desc?: string;
  headerContent?: React.ReactNode;
}

const ComponentCard: React.FC<ComponentCardProps> = ({
  title,
  children,
  className = "",
  desc = "",
  headerContent,
}) => {
  const hasRenderableChildren = React.Children.count(children) > 0;

  return (
    <div className={`${styles.card} ${className}`.trim()}>
      <div className={styles.header}>
        <div className={styles.titles}>
          <h3 className={styles.title}>{title}</h3>
          {desc && <p className={styles.desc}>{desc}</p>}
        </div>
        <div className={styles.headerContent}>{headerContent}</div>
      </div>

      {hasRenderableChildren && (
        <div className={styles.body}>
          <div className={styles.bodyContent}>{children}</div>
        </div>
      )}
    </div>
  );
};

export default ComponentCard;