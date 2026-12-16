import React, { useEffect } from "react";
import { useActorRef } from "@xstate/react";
import { type MachineInterpreter, portalMachine } from "./Machine";
import { RESTOCK_ATTEMPTS, REVIVE_FLOWER_COST } from "../constants";
import { isUnlimitedAttemptsSfl } from "./Utils";

interface PortalContext {
  portalService: MachineInterpreter;
}

export const PortalContext = React.createContext<PortalContext>(
  {} as PortalContext,
);

export const PortalProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const portalService = useActorRef(
    portalMachine,
  ) as unknown as MachineInterpreter;

  /**
   * Below is how we can listen to messages from the parent window
   */
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const option = RESTOCK_ATTEMPTS.find(
        (option) => option.sfl === event.data.sfl,
      );
      if (
        event.data.event === "purchased" &&
        REVIVE_FLOWER_COST > 0 &&
        event.data.sfl === REVIVE_FLOWER_COST
      ) {
        portalService.send({ type: "PURCHASED_REVIVE", sfl: event.data.sfl });
      } else if (event.data.event === "purchased" && option) {
        portalService.send({ type: "PURCHASED_RESTOCK", sfl: option.sfl });
      } else if (
        event.data.event === "purchased" &&
        isUnlimitedAttemptsSfl(event.data.sfl)
      ) {
        portalService.send({
          type: "PURCHASED_UNLIMITED",
          sfl: event.data.sfl,
        });
      }
    };

    // Add event listener to listen for messages from the parent window
    window.addEventListener("message", handleMessage);

    // Clean up the event listener when component unmounts
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  return (
    <PortalContext.Provider value={{ portalService }}>
      {children}
    </PortalContext.Provider>
  );
};
