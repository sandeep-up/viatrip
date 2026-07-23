/**
 * Standard horizontal container. Keeps content aligned across every section.
 */
function Container({ as: Tag = "div", className = "", children, ...rest }) {
  return (
    <Tag
      className={`mx-auto w-full max-w-7xl px-5 md:px-10 ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default Container;
