import { swagger } from '@elysiajs/swagger';
import { Elysia } from 'elysia';
import { errorHandlerPlugin } from '@/common/errors/error-handler';
import { httpLogger } from '@/config/http_logger';
import { accreditationHandler } from '@/internal/http/handler/accreditation_handler';
import { amiHandler } from '@/internal/http/handler/ami_handler';
import { authIdentityHandler } from '@/internal/http/handler/auth_identity_handler';
import { dashboardHandler } from '@/internal/http/handler/dashboard_handler';
import { documentHandler } from '@/internal/http/handler/document_handler';
import { importHandler } from '@/internal/http/handler/import_handler';
import { masterHandler } from '@/internal/http/handler/master_handler';
import { publicHandler } from '@/internal/http/handler/public_handler';
import { roleHandler } from '@/internal/http/handler/role_handler';
import { sidebarMenuHandler } from '@/internal/http/handler/sidebar_menu_handler';
import { spmiHandler } from '@/internal/http/handler/spmi_handler';
import { surveyHandler } from '@/internal/http/handler/survey_handler';
import { userHandler } from '@/internal/http/handler/user_handler';
import { auth } from '@/lib/auth';

export const app = new Elysia()
  .use(
    swagger({
      path: '/swagger',
      documentation: {
        info: {
          title: process.env.APP_NAME || 'Qalibra API',
          version: '1.0.0',
          description:
            'Sistem Informasi Penjaminan Mutu Internal (SPMI, AMI, Akreditasi & Survei Kinerja) — ElysiaJS + Drizzle PostgreSQL',
        },
        components: {
          securitySchemes: {
            BearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
      },
    }),
  )
  .use(httpLogger)
  .use(errorHandlerPlugin)
  .get('/', () => ({
    success: true,
    message: `Qalibra API running on port ${process.env.APP_PORT ?? 3020}`,
  }))
  .all('/api/auth/*', ({ request }) => auth.handler(request))
  .use(authIdentityHandler)
  .use(publicHandler)
  .use(dashboardHandler)
  .use(masterHandler)
  .use(spmiHandler)
  .use(documentHandler)
  .use(importHandler)
  .use(amiHandler)
  .use(surveyHandler)
  .use(accreditationHandler)
  .use(userHandler)
  .use(roleHandler)
  .use(sidebarMenuHandler)
  .listen(process.env.PORT ?? 3010);

console.log(
  `🦊 [${process.env.NODE_ENV}] ${process.env.APP_NAME} is running at ${app.server?.hostname}:${app.server?.port}`,
);
console.log(
  `📚 Swagger documentation available at http://${app.server?.hostname}:${app.server?.port}/swagger`,
);

export type App = typeof app;
