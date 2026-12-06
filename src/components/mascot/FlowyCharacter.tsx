import { FlowyRig, type FlowyRigProps } from "@/components/mascot/FlowyRig";

export type FlowyCharacterProps = FlowyRigProps;

/** v0.8-compatible entry point; all character artwork is rendered by the articulated SVG rig. */
export function FlowyCharacter(props: FlowyCharacterProps) {
  return <FlowyRig {...props} />;
}
