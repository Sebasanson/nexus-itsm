function authorize(...allowedRoles) {
  return (request, response, next) => {
    if (!request.authUser || !allowedRoles.includes(request.authUser.role)) {
      return response.status(403).json({ error: 'You do not have permission to perform this action' })
    }

    return next()
  }
}

module.exports = authorize
