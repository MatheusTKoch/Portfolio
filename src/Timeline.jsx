import { Box, Container, Text } from "@chakra-ui/react";
import { TimelineConnector, TimelineContent, TimelineItem, TimelineRoot } from "./components/ui/timeline";
import SectionHeading from "./components/SectionHeading";

const experiences = [
  {
    id: "prioriza",
    role: "Desenvolvedor de Software",
    company: "Prioriza Tec",
    period: "mai de 2025 - o momento",
    current: true,
    points: [
      "Desenvolvimento de software para produtos como ERP;",
      "Manutenção, correção e ajustes de bancos de dados PostgreSQL/Firebird;",
      "Atendimento de chamados de desenvolvimento para representantes;"
    ]
  },
  {
    id: "krafti",
    role: "Suporte de Sistema ERP",
    company: "Krafti Tecnologia da Informação",
    period: "jul de 2022 - abr de 2025",
    points: [
      "Atendimento, treinamento e suporte a clientes de sistema ERP;",
      "Instalação e suporte de equipamentos como impressoras e demais equipamentos fiscais;",
      "Manutenção e correção de erros relacionados a bancos de dados Firebird;"
    ]
  },
  {
    id: "celsus",
    role: "Estagiário de Engenharia",
    company: "Celsus",
    period: "fev de 2021 - dez de 2021",
    points: ["Estagiário na área de engenharia de produtos em metalúrgica;"]
  },
  {
    id: "geni",
    role: "Atendente",
    company: "Confeitaria Geni",
    period: "out de 2017 - jan de 2021",
    points: ["Atendente na área de alimentos, atuando como repositor e com manutenção do software da empresa."]
  }
];

function Timeline() {
  return (
    <Box as="section" py={{ base: 8, md: 16 }}>
      <Container maxW="container.lg">
        <SectionHeading>Trajetória Profissional</SectionHeading>
        <Box className="career-timeline" maxW="760px" mx="auto" mt={{ base: 6, md: 8 }} textAlign="left">
          <TimelineRoot size="lg">
            {experiences.map((experience) => (
              <TimelineItem key={experience.id}>
                <TimelineConnector className={experience.current ? "career-dot career-dot-current" : "career-dot"} />
                <TimelineContent>
                  <Text color="whitesmoke" fontWeight="semibold" fontSize={{ base: "md", md: "lg" }} lineHeight="1.3">
                    {experience.role}
                  </Text>
                  <Text color="gray.300" fontSize="sm">
                    {experience.company}
                  </Text>
                  <Text color="gray.500" fontSize="xs" fontVariantNumeric="tabular-nums">
                    {experience.period}
                  </Text>
                  <Box as="ul" mt={2} ps="1.1rem" color="gray.200" fontSize="sm" lineHeight="1.6">
                    {experience.points.map((point) => (
                      <Box as="li" key={point}>
                        {point}
                      </Box>
                    ))}
                  </Box>
                </TimelineContent>
              </TimelineItem>
            ))}
          </TimelineRoot>
        </Box>
      </Container>
    </Box>
  );
}

export default Timeline;
