import { motion as Motion } from 'framer-motion';

const pageVariants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
};

const PageWrapper = ({ children, className = '' }) => {
  return (
    <Motion.main
      variants={pageVariants}
      initial="initial"
      animate="animate"
      transition={{ duration: 0.12, ease: 'easeOut' }}
      className={`min-h-screen ${className}`}
    >
      {children}
    </Motion.main>
  );
};

export default PageWrapper;
