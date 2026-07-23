import ApiError from "../utils/ApiError.js";

/**
 * Joi schema validator factory.
 *
 * Usage:
 *   router.post("/", validate(createUserSchema), controller.create);
 *
 * `location` picks which slice of the request to validate: body|params|query.
 */
export function validate(schema, location = "body") {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[location], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      return next(
        ApiError.badRequest(
          "Validation failed",
          error.details.map((d) => ({ field: d.path.join("."), message: d.message }))
        )
      );
    }
    req[location] = value;
    next();
  };
}
