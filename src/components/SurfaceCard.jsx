import { Box } from "@chakra-ui/react";
import PropTypes from "prop-types";

function SurfaceCard({ children, className = "" }) {
  return (
    <Box
      className={className ? `surface-card ${className}` : "surface-card"}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }}
    >
      <Box className="surface-card-body">{children}</Box>
    </Box>
  );
}

SurfaceCard.propTypes = {
  children: PropTypes.node.isRequired,
  className: PropTypes.string
};

export default SurfaceCard;
