import { setProjectAnnotations } from "@storybook/react-vite";
import { checkAccessibility } from "./accessibility";
import previewAnnotations from "./preview";

// Every story's test ends with the accessibility check, after its play function.
setProjectAnnotations([previewAnnotations, { afterEach: checkAccessibility }]);
