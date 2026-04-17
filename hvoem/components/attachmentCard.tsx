import { uploadFileAction } from "@/actions/uploadFileAction";

export default function AttachmentCard() {
  return (
    <form action={uploadFileAction} className="max-w-xl mx-auto p-6 bg-white border border-gray-200 rounded-lg shadow-md">
      <div className="mb-4">
        <label className="label">Receivers CSV</label>
        <input placeholder="Receiver-CSV" name="rcvCSV" type="file" className="field" required/>
      </div>
      <div className="mb-4">
        <label className="label">Senders CSV</label>
        <input placeholder="Sender-CSV" name="sndCSV" type="file" className="field" required />
      </div>
      <button type="submit" className="button">
        Submit
      </button>
    </form>
  );
}