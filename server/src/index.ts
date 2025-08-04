
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Schema imports
import { 
  createConversationInputSchema,
  updateConversationInputSchema,
  getConversationInputSchema,
  createMessageInputSchema,
  getMessagesInputSchema,
  createItineraryInputSchema,
  getItinerariesInputSchema
} from './schema';

// Handler imports
import { createConversation } from './handlers/create_conversation';
import { getConversation } from './handlers/get_conversation';
import { updateConversation } from './handlers/update_conversation';
import { createMessage } from './handlers/create_message';
import { getMessages } from './handlers/get_messages';
import { createItinerary } from './handlers/create_itinerary';
import { getItineraries } from './handlers/get_itineraries';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Conversation management
  createConversation: publicProcedure
    .input(createConversationInputSchema)
    .mutation(({ input }) => createConversation(input)),

  getConversation: publicProcedure
    .input(getConversationInputSchema)
    .query(({ input }) => getConversation(input)),

  updateConversation: publicProcedure
    .input(updateConversationInputSchema)
    .mutation(({ input }) => updateConversation(input)),

  // Message management
  createMessage: publicProcedure
    .input(createMessageInputSchema)
    .mutation(({ input }) => createMessage(input)),

  getMessages: publicProcedure
    .input(getMessagesInputSchema)
    .query(({ input }) => getMessages(input)),

  // Itinerary management
  createItinerary: publicProcedure
    .input(createItineraryInputSchema)
    .mutation(({ input }) => createItinerary(input)),

  getItineraries: publicProcedure
    .input(getItinerariesInputSchema)
    .query(({ input }) => getItineraries(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`TRPC server listening at port: ${port}`);
}

start();
