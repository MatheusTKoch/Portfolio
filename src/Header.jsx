import { FaGithub, FaLinkedin } from "react-icons/fa";
import { IconButton, Flex, Box, Text } from "@chakra-ui/react";
import { whiteLine } from "./whiteLine";

function Header() {
  return (
    <Box
      as="header"
      position="fixed"
      top={0}
      left={0}
      right={0}
      zIndex={1000}
      backdropFilter="blur(18px)"
      backgroundColor="rgba(8, 8, 12, 0.62)"
      color="white"
    >
      <Flex
        maxW="container.lg"
        mx="auto"
        py={3}
        px={6}
        justify="space-between"
        align="center"
      >
        <Text fontSize="lg" fontWeight="semibold" letterSpacing="tight" color="whitesmoke">
          Matheus T. K.
        </Text>

        <Flex gap={2}>
          {/* type nulo evita que o Button da Chakra grave type="button" no <a>. */}
          <IconButton
            asChild
            type={null}
            aria-label="GitHub"
            variant="ghost"
            rounded="full"
            size="md"
            bg="transparent"
            color="white"
            borderWidth="1px"
            borderColor="whiteAlpha.400"
            _hover={{
              bg: "whiteAlpha.200",
              borderColor: "whiteAlpha.800",
              textDecoration: "none"
            }}
          >
            <a
              href="https://github.com/MatheusTKoch"
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaGithub size={18} color="white" />
            </a>
          </IconButton>
          <IconButton
            asChild
            type={null}
            aria-label="LinkedIn"
            variant="ghost"
            rounded="full"
            size="md"
            bg="transparent"
            color="white"
            borderWidth="1px"
            borderColor="whiteAlpha.400"
            _hover={{
              bg: "whiteAlpha.200",
              borderColor: "whiteAlpha.800",
              textDecoration: "none"
            }}
          >
            <a
              href="https://www.linkedin.com/in/matheus-trilha-koch-712806162/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaLinkedin size={18} color="white" />
            </a>
          </IconButton>
        </Flex>
      </Flex>
      <Box h="1px" background={whiteLine} />
    </Box>
  );
}

export default Header;
