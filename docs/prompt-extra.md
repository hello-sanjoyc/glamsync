### Implement the below features if not already done

1. The NextJS project should connect to the NodeJS+Fastify REST APIs. Remove all mock data from the "web" project.
2. In the "web" project, add a wrapper function to call the REST APIs using Axios. Refer "/Users/sanjoyc/Development/strapi-cms/wbdstb/inno_chal/code/apps/web/src/lib/api-client.ts"
3. In the "web" project, add a file where all the REST APIs will be listed module wise. Refer "/Users/sanjoyc/Development/strapi-cms/wbdstb/inno_chal/code/apps/web/src/lib/endpoints.ts"

---

4. Use Google oAuth authentication for Makeup Artists registration and login along with normal email and password.
5. Use country data from "countries" table. Make the relevant changes accordingly.
6. Create a table "states" for state names related to the country "India" only. For non Indian states, use "Other" with the text field.
7. System will save State name as text not UUID in the relevant tables.
