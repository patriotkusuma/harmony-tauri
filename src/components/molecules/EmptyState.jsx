import React from "react";
import { Button } from "reactstrap";

/**
 * Reusable empty state component for lists, tables, and cards.
 *
 * @param {Object} props
 * @param {string|React.ReactNode} [props.icon="fas fa-inbox"] - FontAwesome class name or custom icon element.
 * @param {string} [props.title="Belum ada data"] - Primary empty state heading.
 * @param {string} [props.description=""] - Optional supporting description text.
 * @param {React.ReactNode} [props.action] - Custom action node (takes precedence over actionLabel/onAction).
 * @param {string} [props.actionLabel] - Label for default action button when `onAction` is provided.
 * @param {Function} [props.onAction] - Click handler for default action button.
 * @param {string} [props.actionColor="primary"] - Reactstrap button color for default action button.
 * @param {boolean} [props.compact=false] - Use smaller vertical padding for inline/card contexts.
 * @param {boolean} [props.bordered=false] - Render subtle dashed border and background.
 * @param {string} [props.className=""] - Extra CSS classes for the root container.
 * @param {React.ReactNode} [props.children] - Optional extra content below description.
 */
const EmptyState = ({
  icon = "fas fa-inbox",
  title = "Belum ada data",
  description = "",
  action = null,
  actionLabel = "",
  onAction = null,
  actionColor = "primary",
  compact = false,
  bordered = false,
  className = "",
  children = null,
}) => {
  const rootClasses = [
    "ui-empty",
    compact ? "ui-empty--compact" : "",
    bordered ? "ui-empty--bordered" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const renderIcon = () => {
    if (!icon) return null;
    if (typeof icon === "string") {
      return <i className={icon} aria-hidden="true" />;
    }
    return icon;
  };

  const renderedAction =
    action ||
    (actionLabel && typeof onAction === "function" ? (
      <Button color={actionColor} size="sm" onClick={onAction}>
        {actionLabel}
      </Button>
    ) : null);

  return (
    <div className={rootClasses} role="status">
      {icon && <div className="ui-empty__icon">{renderIcon()}</div>}
      {title && <h4 className="ui-empty__title">{title}</h4>}
      {description && <p className="ui-empty__description">{description}</p>}
      {children}
      {renderedAction && <div className="ui-empty__action">{renderedAction}</div>}
    </div>
  );
};

export default EmptyState;
