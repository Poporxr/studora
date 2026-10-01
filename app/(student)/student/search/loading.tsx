import styles from "../_components/discovery.module.css";
export default function SearchLoading() {
  return (
    <div className={styles.discovery}>
      <div className={styles.main} aria-busy="true" aria-label="Loading search">
        <header className={styles.searchHeader}>
          <div className={styles.titleRow}>
            <h1>Explore</h1>
          </div>
          <div className={styles.searchBox}>Search Studora</div>
        </header>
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
