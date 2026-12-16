import { useEffect, useRef, useState } from "react";
import { Box } from "@chakra-ui/react";
import PropTypes from "prop-types";

function Reveal({ children }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio <= 0) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0, rootMargin: "0px 0px -6% 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Box ref={ref} className={visible ? "section-reveal is-visible" : "section-reveal"}>
      {children}
    </Box>
  );
}

Reveal.propTypes = {
  children: PropTypes.node
};

export default Reveal;
