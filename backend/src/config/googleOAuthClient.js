import { OAuth2Client } from "google-auth-library";
import { env } from "./env.js";

const oauth2Client = new OAuth2Client(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
);

export default oauth2Client;
