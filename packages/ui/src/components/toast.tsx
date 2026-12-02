"use client"

import { Toaster, toast, type ToasterProps } from "sonner"
import { Icon } from "../icons/icon"

export { toast }

export function Toast({ icons }: Pick<ToasterProps, "icons"> = {}) {
  return (
    <Toaster
      className="ui-toaster"
      position="bottom-right"
      offset={{
        right: "max(1.25rem, env(safe-area-inset-right))",
        bottom:
          "calc(max(1.25rem, env(safe-area-inset-bottom)) + var(--ui-toast-clearance, 0px))",
      }}
      mobileOffset={{
        left: "max(0.75rem, env(safe-area-inset-left))",
        right: "max(0.75rem, env(safe-area-inset-right))",
        bottom:
          "calc(max(0.75rem, env(safe-area-inset-bottom)) + var(--ui-toast-clearance, 0px))",
      }}
      closeButton
      visibleToasts={3}
      gap={10}
      icons={{
        success: <Icon name="check" size={18} />,
        error: <Icon name="alert" size={18} />,
        warning: <Icon name="alert" size={18} />,
        info: <Icon name="bell" size={18} />,
        close: <Icon name="close" size={16} />,
        ...icons,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "ui-toast",
          content: "ui-toast-content",
          icon: "ui-toast-icon",
          title: "ui-toast-title",
          description: "ui-toast-description",
          actionButton: "ui-toast-action",
          cancelButton: "ui-toast-action",
          closeButton: "ui-toast-close",
        },
      }}
    />
  )
}
