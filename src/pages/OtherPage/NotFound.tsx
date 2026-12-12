import GridShape from "../../components/common/GridShape";
import { Link } from "react-router";
import PageMeta from "../../components/common/PageMeta";
import styles from "./NotFound.module.scss";

export default function NotFound() {
  return (
    <>
      <PageMeta
        title="Página não encontrada | Matisse"
        description="Página não encontrada"
      />
      <div className={styles.notFoundPage}>
        <GridShape />
        <div className={styles.content}>
          <h1 className={styles.errorTitle}>
            ERROR
          </h1>

          <img src="/images/error/404.svg" alt="404" className={styles.imageLight} />
          <img
            src="/images/error/404-dark.svg"
            alt="404"
            className={styles.imageDark}
          />

          <p className={styles.message}>
            We can’t seem to find the page you are looking for!
          </p>

          <Link
            to="/"
            className={styles.homeLink}
          >
            Back to Home Page
          </Link>
        </div>
        {}
        <p className={styles.copyright}>
          &copy; {new Date().getFullYear()} - Matisse
        </p>
      </div>
    </>
  );
}
