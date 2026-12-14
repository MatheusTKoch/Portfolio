import { Box, Container, Text, HStack, Link, Icon } from "@chakra-ui/react";
import { FaGithub, FaLinkedin } from "react-icons/fa";

const whiteLine =
  "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.92), rgba(255,255,255,0))";

function Contact() {
  const year = new Date().getFullYear();

  return (
    <Box as="footer" pt={{ base: 12, md: 16 }} pb={{ base: 8, md: 10 }}>
      <Container maxW="container.lg">
        <Box h="1px" mb={{ base: 8, md: 10 }} background={whiteLine} />
        <Text fontSize={{ base: "xl", md: "2xl" }} fontWeight="semibold" color="whitesmoke">
          Contato
        </Text>
        <Text mt={2} color="gray.400" fontSize="sm">
          Matheus T. K. — desenvolvedor de software
        </Text>

        <HStack spacing={4} justify="center" mt={8}>
          <Link
            href="https://github.com/MatheusTKoch"
            target="_blank"
            rel="noopener noreferrer"
            display="inline-flex"
            alignItems="center"
            gap={2}
            px={4}
            py={2}
            borderRadius="full"
            borderWidth="1px"
            borderColor="whiteAlpha.300"
            color="whitesmoke"
            _hover={{
              textDecoration: "none",
              borderColor: "whiteAlpha.700",
              bg: "whiteAlpha.100"
            }}
          >
            <Icon as={FaGithub} boxSize={4} />
            GitHub
          </Link>
          <Link
            href="https://www.linkedin.com/in/matheus-trilha-koch-712806162/"
            target="_blank"
            rel="noopener noreferrer"
            display="inline-flex"
            alignItems="center"
            gap={2}
            px={4}
            py={2}
            borderRadius="full"
            borderWidth="1px"
            borderColor="whiteAlpha.300"
            color="whitesmoke"
            _hover={{
              textDecoration: "none",
              borderColor: "whiteAlpha.700",
              bg: "whiteAlpha.100"
            }}
          >
            <Icon as={FaLinkedin} boxSize={4} />
            LinkedIn
          </Link>
        </HStack>

        <Text mt={8} color="gray.500" fontSize="xs">
          © {year}
        </Text>
      </Container>
    </Box>
  );
}

export default Contact;
