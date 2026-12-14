export {};
declare global {
  interface Window {
    __MANUS_CONFIG__?: {
      projectId: string;
      oauthPortalUrl: string;
      apiUrl: string;
      apiBrowserKey: string;
      stripePublishableKey: string;
    };
    Stripe?: (publishableKey: string) => {
      initCheckoutFormSdk: (options: {
        clientSecret: string;
        appearance: Record<string, unknown>;
      }) => {
        createForm: (options: { layout: "expanded" }) => {
          mount: (element: HTMLElement) => void;
          unmount?: () => void;
          on: (event: "confirm", handler: (event: unknown) => void) => void;
        };
        loadActions: () => Promise<{
          type: string;
          actions?: {
            confirm: (options: { formConfirmEvent: unknown }) => Promise<unknown>;
          };
        }>;
      };
    };
  }
}
