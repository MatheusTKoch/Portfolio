import { Box, Container, SimpleGrid, Text } from "@chakra-ui/react";
import SectionHeading from "./components/SectionHeading";
import SurfaceCard from "./components/SurfaceCard";

const deliveries = [
  {
    index: "01",
    title: "Integração tributária IMendes",
    context: "ERP Delphi",
    points: [
      "Consulta individual e em lote",
      "Vínculo de produtos",
      "Logs em JSON",
      "Preparação de homologação"
    ]
  },
  {
    index: "02",
    title: "Emissão de NFe, NFCe e NFSe",
    context: "ERP Delphi · ambiente multiempresa",
    points: [
      "Volumes e peso",
      "Desconto por item",
      "CFOP",
      "Tratamento de rejeições"
    ]
  },
  {
    index: "03",
    title: "PDV e cobrança",
    context: "ERP Delphi",
    points: [
      "Venda fiscal e não fiscal",
      "TEF e PIX",
      "Impressão de cupom e etiquetas",
      "Divergências de boleto Sicredi entre o portal e o ERP"
    ]
  },
  {
    index: "04",
    title: "Portal do cliente",
    context: "Laravel e Vue.js",
    points: [
      "Módulo Parâmetros ERP, com cerca de 633 parâmetros extraídos do Delphi",
      "SPA com revisões e permissões por perfil",
      "Base de Conhecimento com importação, links públicos e imagens"
    ]
  }
];

function Deliveries() {
  return (
    <Box as="section" py={{ base: 8, md: 16 }} px={{ base: 4, md: 0 }}>
      <Container maxW="container.lg">
        <SectionHeading>Entregas</SectionHeading>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: 4, md: 6 }} mt={{ base: 6, md: 8 }}>
          {deliveries.map((delivery) => (
            <SurfaceCard key={delivery.index}>
              <Box p={{ base: 5, md: 6 }} textAlign="left" h="100%">
                <Text color="rgba(255, 255, 255, 0.62)" fontSize="sm" fontWeight="semibold" letterSpacing="0.14em">
                  {delivery.index}
                </Text>
                <Text as="h3" mt={2} color="whitesmoke" fontSize="xl" fontWeight="semibold" lineHeight="1.3">
                  {delivery.title}
                </Text>
                <Text mt={1} color="gray.400" fontSize="sm">
                  {delivery.context}
                </Text>
                <Box as="ul" mt={4} ps="1.1rem" color="gray.200" fontSize="sm" lineHeight="1.6">
                  {delivery.points.map((point) => (
                    <Box as="li" key={point} mt={1}>
                      {point}
                    </Box>
                  ))}
                </Box>
              </Box>
            </SurfaceCard>
          ))}
        </SimpleGrid>
      </Container>
    </Box>
  );
}

export default Deliveries;
