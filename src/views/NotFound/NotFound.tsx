import { Link } from 'react-router';
import styles from './not-found.module.css';

const NotFound = () => (
  <div className={styles.notFound}>
    <h1 className={styles.title}>404</h1>
    <p>Error 404 - Not found</p>
    <Link to="/" className={styles.button}>
      Back Home
    </Link>
  </div>
);

export default NotFound;
