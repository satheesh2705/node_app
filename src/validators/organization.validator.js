import Joi from "joi";

export const organizationSchema = Joi.object({
  name: Joi.string().max(150).required(),
  domains: Joi.array().items(Joi.string().max(253)).min(1).max(2).required(),
  iconUrl: Joi.alternatives().try(
    Joi.string().uri(),   
    Joi.object({         
      originalname: Joi.string().required(),
      mimetype: Joi.string().required(),
      buffer: Joi.binary().required()
    })
  ).optional().allow(null, ''),
  description: Joi.string().optional().allow("", null),
  adminEmail: Joi.string().required(),
  adminName: Joi.string().required(),
  status: Joi.number().valid(0, 1).default(1),
  
});

export const updateOrganizationSchema = Joi.object({
  name: Joi.string().max(150).optional(),
  description: Joi.string().optional().allow("", null),
  organizationId:Joi.string().required(),
  adminEmail:Joi.string().required(),
  iconUrl: Joi.alternatives().try(
    Joi.string().uri(),   
    Joi.object({         
      originalname: Joi.string().required(),
      mimetype: Joi.string().required(),
      buffer: Joi.binary().required()
    })
  ).optional().allow(null, ''),
  domains: Joi.array().items(Joi.string().max(253)).min(1).max(2).required(),
  adminName: Joi.string().required(),
  status: Joi.number().valid(0, 1).default(1),
})

export const createCategorySchema = Joi.object({
  categoryName: Joi.string().max(60).required(),
  description: Joi.string().optional().allow("", null),
  status: Joi.required(),
  iconUrl: Joi.alternatives().try(
    Joi.string().uri(),   
    Joi.object({         
      originalname: Joi.string().required(),
      mimetype: Joi.string().required(),
      buffer: Joi.binary().required()
    })
  ).optional().allow(null, '')
})

export const updateCategorySchema = Joi.object({
  categoryId: Joi.string().required(),
  categoryName: Joi.string().max(60).required(),
  description: Joi.string().optional().allow("", null),
  status: Joi.required(),
  iconUrl: Joi.alternatives().try(
    Joi.string().uri(),   
    Joi.object({         
      originalname: Joi.string().required(),
      mimetype: Joi.string().required(),
      buffer: Joi.binary().required()
    })
  ).optional().allow(null, '')
});
export const organizationId = Joi.object({
  id: Joi.string().required(),
});

export const paramShema = Joi.object({
  id: Joi.string().uuid().required(),  
});