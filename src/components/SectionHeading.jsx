import { Text } from "@chakra-ui/react";
import PropTypes from "prop-types";

function SectionHeading({ children }) {
  return (
    <Text
      as="h2"
      fontSize={{ base: "2xl", md: "3xl" }}
      fontWeight="bold"
      textAlign="center"
      color="whitesmoke"
      mb={{ base: 3, md: 5 }}
    >
      {children}
    </Text>
  );
}

SectionHeading.propTypes = {
  children: PropTypes.node.isRequired
};

export default SectionHeading;
