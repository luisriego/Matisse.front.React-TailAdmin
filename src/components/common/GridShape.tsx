import styles from "./GridShape.module.scss";

export default function GridShape() {
  return (
    <>
      <div className={styles.shapeTop}>
        <img src="/images/shape/grid-01.svg" alt="grid" />
      </div>
      <div className={styles.shapeBottom}>
        <img src="/images/shape/grid-01.svg" alt="grid" />
      </div>
    </>
  );
}
