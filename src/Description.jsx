import { Box, Text, Container } from "@chakra-ui/react";
import ParticleText from "./ParticleText";

function Description() {
  return (
    <Box as="section" py={{ base: 8, md: 16 }} px={{ base: 4, md: 8 }}>
      <Container maxW="container.lg">
        <ParticleText text="Sobre Mim" />
        <Text
          mt={{ base: 4, md: 6 }}
          fontSize={{ base: "md", md: "lg" }}
          color="whitesmoke"
          textAlign="center"
          maxW="720px"
          mx="auto"
        >
          Desenvolvedor Full Stack focado em resolução de problemas, com experiência em suporte e
          desenvolvimento de sistemas ERP. Atuo com Delphi no desktop e com Vue.js, Node.js e
          PostgreSQL no ecossistema web. Busco soluções eficientes, escaláveis e bem estruturadas
          — do atendimento a chamados até a entrega de features.
        </Text>
      </Container>
    </Box>
  );
}

export default Description;
