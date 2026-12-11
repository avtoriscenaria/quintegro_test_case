import { ApolloServer } from 'apollo-server-express';
import { typeDefs } from './schema';
import { createResolvers } from './resolvers';
import { OrderService } from '../services/orderService';
import { AuthService } from '../services/authService';
import { PromoService } from '../services/promoService';
import { SavedCardService } from '../services/savedCardService';
import { SavedAddressService } from '../services/savedAddressService';

export const createApolloServer = (orderService: OrderService, authService: AuthService, promoService: PromoService, savedCardService: SavedCardService, savedAddressService: SavedAddressService) => {
  const resolvers = createResolvers(orderService, authService, promoService, savedCardService, savedAddressService);

  return new ApolloServer({
    typeDefs,
    resolvers,
    context: ({ req }) => ({ req }),
    formatError: (error) => {
      console.error('GraphQL Error:', error);
      return {
        message: error.message,
        path: error.path
      };
    },
    introspection: true,
    playground: true
  });
};
