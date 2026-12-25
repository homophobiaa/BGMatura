import { requireAdmin } from "@/features/admin/server/authorization";
import { editorialResponse, readEditorialForm } from "@/features/admin/server/http";
import { imageUploadLimits } from "@/features/images/image";
import { uploadImage } from "@/features/images/server/image-upload";

/** Room for the description fields and the form's own markup beside the file. */
const formOverheadBytes = 64 * 1024;

export async function POST(request: Request) {
  return editorialResponse(async () => {
    await requireAdmin(request.headers);
    return uploadImage(await readEditorialForm(request, imageUploadLimits.fileBytes + formOverheadBytes), request.headers);
  });
}
