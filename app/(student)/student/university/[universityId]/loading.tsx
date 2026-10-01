import styles from "../../_components/discovery.module.css";
export default function UniversityLoading() {
  return (
    <div className={styles.discovery}>
      <div
        className={styles.main}
        aria-busy="true"
        aria-label="Loading university"
      >
        <div className={styles.campusCover} />
        <div className={styles.loading}>
          <div className={styles.skeletonGrid}>
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
