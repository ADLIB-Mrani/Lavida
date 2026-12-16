import {
  Client,
  Account,
  Storage,
  Permission,
  Role,
  ID,
  Query,
} from "appwrite";
const client = new Client()
  .setEndpoint("https://fra.cloud.appwrite.io/v1")
  .setProject("6b108f800031ec79a1c6");
const account = new Account(client),
  storage = new Storage(client),
  bucketId = "lavida";
export async function login(email, password, signup) {
  if (signup) await account.create({ userId: ID.unique(), email, password });
  await account.createEmailPasswordSession({ email, password });
}
export const user = () => account.get();
export const logout = () => account.deleteSession({ sessionId: "current" });
export async function backup(data) {
  const role = Role.user((await user()).$id);
  const file = new File([data], "lavida.json", { type: "application/json" });
  if (file.size > 4900000) throw Error();
  return storage.createFile({
    bucketId,
    fileId: ID.unique(),
    file,
    permissions: [Permission.read(role), Permission.delete(role)],
  });
}
export async function list() {
  return (
    await storage.listFiles({
      bucketId,
      queries: [Query.orderDesc("$createdAt"), Query.limit(100)],
    })
  ).files;
}
export const remove = (fileId) => storage.deleteFile({ bucketId, fileId });
export async function restore(fileId) {
  const url = storage.getFileDownload({ bucketId, fileId });
  const headers = {};
  const fallback = localStorage.getItem("cookieFallback");
  if (fallback) headers["X-Fallback-Cookies"] = fallback;
  const response = await fetch(url, { headers, credentials: "include" });
  if (!response.ok) throw Error();
  return response.text();
}
