import { useState } from "react";
import { Text, IconButton, Box, Container, SimpleGrid } from "@chakra-ui/react";
import { FaVuejs, FaReact, FaNodeJs, FaPython, FaDocker, FaFire } from "react-icons/fa";
import { IoLogoJavascript } from "react-icons/io5";
import { SiTypescript, SiPostgresql, SiDelphi, SiRedis } from "react-icons/si";
import { Tooltip } from "./components/ui/tooltip";
import SectionHeading from "./components/SectionHeading";
import TechGraph from "./TechGraph";
import { webglAvailable } from "./webgl/useThreeCanvas";

const technologies = [
  {
    id: "vue",
    label: "Vue",
    icon: FaVuejs,
    color: "#4ade80",
    description: "Framework principal para interfaces web modernas"
  },
  {
    id: "react",
    label: "React",
    icon: FaReact,
    color: "#22d3ee",
    description: "Biblioteca JavaScript para interfaces de usuário"
  },
  {
    id: "node",
    label: "Node",
    icon: FaNodeJs,
    color: "#4ade80",
    description: "Runtime JavaScript para APIs e backends"
  },
  {
    id: "javascript",
    label: "Javascript",
    icon: IoLogoJavascript,
    color: "#facc15",
    description: "Linguagem base para desenvolvimento web"
  },
  {
    id: "typescript",
    label: "Typescript",
    icon: SiTypescript,
    color: "#60a5fa",
    description: "JavaScript tipado para projetos mais robustos"
  },
  {
    id: "postgresql",
    label: "PostgreSQL",
    icon: SiPostgresql,
    color: "#3b82f6",
    description: "Banco relacional usado em ERP e projetos web"
  },
  {
    id: "firebird",
    label: "Firebird",
    icon: FaFire,
    color: "#fb923c",
    description: "Banco de dados utilizado em sistemas ERP"
  },
  {
    id: "delphi",
    label: "Delphi",
    icon: SiDelphi,
    color: "#ef4444",
    description: "Desenvolvimento desktop para sistemas ERP"
  },
  {
    id: "docker",
    label: "Docker",
    icon: FaDocker,
    color: "#38bdf8",
    description: "Containerização de aplicações e infraestrutura"
  },
  {
    id: "redis",
    label: "Redis",
    icon: SiRedis,
    color: "#f87171",
    description: "Cache e sessões em aplicações web"
  },
  {
    id: "python",
    label: "Python",
    icon: FaPython,
    color: "#60a5fa",
    description: "Scripts, automações e ferramentas auxiliares"
  }
];

const topics = [
  {
    id: "erp",
    label: "ERP",
    description: "PDV, fiscal, estoque e financeiro. Mais de 4 anos no ecossistema."
  },
  {
    id: "architecture",
    label: "Arquitetura de Software",
    description: "Organização de sistemas em camadas e módulos, do desktop ao web."
  },
  {
    id: "databases",
    label: "Banco de Dados / SQL",
    description: "Migração de dados e otimização de queries."
  },
  {
    id: "apis",
    label: "APIs REST / Backend",
    description: "APIs em Node.js para aplicações web."
  },
  {
    id: "scraping",
    label: "Web Scraping",
    description: "Coleta de cotações sem depender de APIs pagas, como no DiviSmart."
  },
  {
    id: "automation",
    label: "Automação / Scripts",
    description: "Scripts de backup, ajuste e limpeza de dados."
  },
  {
    id: "support",
    label: "Suporte de ERP",
    description: "Suporte nível 3, levantamento de requisitos e treinamento de usuários."
  },
  {
    id: "desktop",
    label: "Desenvolvimento Desktop",
    description: "Aplicações Delphi para ERP e automação comercial."
  },
  {
    id: "fiscal",
    label: "Bibliotecas Fiscais / ACBr",
    description: "Emissão de NFe, NFCe e NFSe, SAT e TEF em Delphi."
  }
];

const links = [
  ["erp", "delphi"],
  ["erp", "postgresql"],
  ["erp", "firebird"],
  ["erp", "fiscal"],
  ["erp", "support"],
  ["erp", "desktop"],
  ["erp", "databases"],
  ["erp", "architecture"],
  ["architecture", "apis"],
  ["architecture", "databases"],
  ["architecture", "desktop"],
  ["architecture", "docker"],
  ["databases", "postgresql"],
  ["databases", "firebird"],
  ["databases", "redis"],
  ["databases", "automation"],
  ["databases", "support"],
  ["apis", "node"],
  ["apis", "python"],
  ["apis", "postgresql"],
  ["apis", "redis"],
  ["apis", "docker"],
  ["apis", "scraping"],
  ["scraping", "node"],
  ["automation", "python"],
  ["fiscal", "delphi"],
  ["fiscal", "support"],
  ["desktop", "delphi"],
  ["desktop", "python"],
  ["javascript", "typescript"],
  ["javascript", "node"],
  ["javascript", "vue"],
  ["javascript", "react"],
  ["typescript", "vue"],
  ["typescript", "react"],
  ["vue", "node"],
  ["node", "postgresql"],
  ["node", "redis"],
  ["node", "docker"],
  ["delphi", "firebird"],
  ["delphi", "postgresql"]
];

const graphNodes = [
  ...technologies.map((tech) => ({ ...tech, kind: "tech" })),
  ...topics.map((topic) => ({ ...topic, kind: "topic" }))
];

function TechnologyGrid() {
  return (
    <SimpleGrid
      columns={{ base: 2, sm: 3, md: 4 }}
      gap={8}
      justifyItems="center"
      maxW="900px"
      mx="auto"
      px={{ base: 10, md: 14 }}
    >
      {technologies.map((tech) => {
        const Icon = tech.icon;
        return (
          <Tooltip key={tech.label} content={tech.description} interactive>
            <IconButton
              aria-label={tech.label}
              size="2xl"
              variant="ghost"
              color={tech.color}
              rounded="xl"
              transition="all 0.3s"
              _hover={{
                transform: "translateY(-4px)",
                bg: "whiteAlpha.200"
              }}
              bg="transparent"
            >
              <Icon />
            </IconButton>
          </Tooltip>
        );
      })}
    </SimpleGrid>
  );
}

function Technologies() {
  const [graph, setGraph] = useState(() => webglAvailable());

  return (
    <Box as="section" py={{ base: 25, md: 35 }}>
      <Container maxW="container.lg">
        <SectionHeading>Tecnologias</SectionHeading>
        {graph ? (
          <>
            <Text mb={{ base: 2, md: 4 }} color="gray.400" fontSize="sm" textAlign="center">
              Passe o mouse ou toque em um ponto para ver as conexões
            </Text>
            <TechGraph nodes={graphNodes} links={links} onUnavailable={() => setGraph(false)} />
          </>
        ) : (
          <TechnologyGrid />
        )}
      </Container>
    </Box>
  );
}

export default Technologies;
