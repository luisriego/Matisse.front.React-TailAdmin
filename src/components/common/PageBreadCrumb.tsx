import { Link } from "react-router-dom";
import styles from "./PageBreadCrumb.module.scss";

interface BreadcrumbProps {
  pageTitle: string;
}

const PageBreadcrumb: React.FC<BreadcrumbProps> = ({ pageTitle }) => {
  return (
    <div className={styles.wrapper}>
      <h2
        className={styles.title}
      >
        {pageTitle}
      </h2>
      <nav>
        <ol className={styles.trail}>
          <li>
            <Link
              className={styles.link}
              to="/"
            >
              Home
              <svg
                className={styles.chevron}
                width="17"
                height="16"
                viewBox="0 0 17 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6.0765 12.667L10.2432 8.50033L6.0765 4.33366"
                  stroke=""
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </li>
          <li className={styles.current}>
            {pageTitle}
          </li>
        </ol>
      </nav>
    </div>
  );
};

export default PageBreadcrumb;
