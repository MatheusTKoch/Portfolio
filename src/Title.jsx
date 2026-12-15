import { useEffect, useState } from "react";
import { Box, Text, Flex, useBreakpointValue } from "@chakra-ui/react";
import './App.css';

const GREETING = "Olá, eu sou o";
const NAME = "Matheus";

const TYPING_START_DELAY = 700;
const KEY_DELAY_MIN = 90;
const KEY_DELAY_MAX = 170;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function useTypedLength(length) {
  const [typed, setTyped] = useState(() => (prefersReducedMotion() ? length : 0));

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    let count = 0;
    let timer = 0;

    const typeNext = () => {
      count += 1;
      setTyped(count);
      if (count >= length) return;
      const delay = KEY_DELAY_MIN + Math.random() * (KEY_DELAY_MAX - KEY_DELAY_MIN);
      timer = window.setTimeout(typeNext, delay);
    };

    timer = window.setTimeout(typeNext, TYPING_START_DELAY);
    return () => window.clearTimeout(timer);
  }, [length]);

  return typed;
}

function Title() {
  const fontSize = useBreakpointValue({
    base: "3xl",
    sm: "4xl",
    md: "5xl",
    lg: "6xl"
  });

  const typed = useTypedLength(NAME.length);
  const isTyping = typed < NAME.length;

  return (
    <Box 
      as="section"
      width="100%"
      paddingTop={{ base: "120px", md: "140px" }}
      paddingBottom={{ base: "40px", md: "60px" }}
      minHeight={{ base: "30vh", md: "40vh" }}
      position="relative"
      zIndex="1"
    >
      <Flex
        direction="column"
        align="center"
        justify="center"
        maxW="1200px"
        mx="auto"
        px={{ base: 4, md: 8 }}
      >
        <Text
          as="h1"
          aria-label={`${GREETING} ${NAME}`}
          fontSize={fontSize}
          fontWeight="bold"
          lineHeight="1.5"
          textAlign="center"
          letterSpacing="tight"
          color="whitesmoke"
        >
          <span aria-hidden="true">
            {GREETING}{" "}
            {/* O ::before invisível, sem altura, já dá ao bloco a largura do nome inteiro: o título não se mexe enquanto as letras entram. */}
            <Box
              as="span"
              display="inline-block"
              whiteSpace="nowrap"
              textAlign="left"
              data-text={NAME}
              _before={{ content: "attr(data-text)", display: "block", height: "0", visibility: "hidden" }}
            >
              {NAME.slice(0, typed)}
              <span className={isTyping ? "type-cursor" : "type-cursor is-blinking"} />
            </Box>
          </span>
        </Text>
        <Text
          mt={6}
          fontSize={{ base: "lg", md: "xl" }}
          color="gray.300"
          textAlign="center"
          maxW="720px"
        >
          Desenvolvedor de Software com foco em sistemas ERP (Delphi) e aplicações web full stack — estudante de Análise e Desenvolvimento de Sistemas
        </Text>
      </Flex>
    </Box>
  );
}

export default Title;