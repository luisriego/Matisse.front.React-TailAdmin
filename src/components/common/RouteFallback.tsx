import styles from "./RouteFallback.module.scss";

export default function RouteFallback() {
  return (
    <div className={styles.pageWrap}>
      <div
        className={styles.spinner}
        role="status"
        aria-label="Carregando página"
      />
    </div>
  );
}
