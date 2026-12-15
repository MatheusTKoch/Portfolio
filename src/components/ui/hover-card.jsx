import { HoverCard as ChakraHoverCard, Portal } from "@chakra-ui/react";
import * as React from "react";
import PropTypes from "prop-types";

export const HoverCard = React.forwardRef(function HoverCard(props, ref) {
  const {
    children,
    content,
    contentProps,
    portalled = true,
    portalRef,
    disabled,
    ...rest
  } = props;

  if (disabled) return children;

  return (
    <ChakraHoverCard.Root openDelay={140} closeDelay={80} {...rest}>
      <ChakraHoverCard.Trigger asChild>{children}</ChakraHoverCard.Trigger>
      <Portal disabled={!portalled} container={portalRef}>
        <ChakraHoverCard.Positioner>
          <ChakraHoverCard.Content ref={ref} className="commit-hover-card" {...contentProps}>
            {content}
          </ChakraHoverCard.Content>
        </ChakraHoverCard.Positioner>
      </Portal>
    </ChakraHoverCard.Root>
  );
});

HoverCard.propTypes = {
  children: PropTypes.node,
  content: PropTypes.node,
  contentProps: PropTypes.object,
  portalled: PropTypes.bool,
  portalRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.any })]),
  disabled: PropTypes.bool
};
