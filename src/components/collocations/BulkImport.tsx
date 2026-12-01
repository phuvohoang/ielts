import { useState } from "react";
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "../astryx/typography";
import { PracticePanel } from "../practice/PracticePanel";
import { Textarea } from "../ui/textarea";
import { NativeSelect } from "../ui/native-select";
import { Button } from "../ui/button";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "../ui/table";
import {
  previewPaste,
  type Order,
  type PasteRow,
} from "../../lib/collocations/import";
import { importCollocations } from "../../lib/collocations/storage";
import type { Collocation } from "../../lib/collocations/model";
export function BulkImport({
  items,
  reload,
}: {
  items: Collocation[];
  reload: () => Promise<unknown>;
}) {
  const [text, setText] = useState(""),
    [order, setOrder] = useState<Order>("en-vi"),
    [rows, setRows] = useState<PasteRow[]>(),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const invalid = rows?.some((row) => row.error),
    changed =
      rows?.filter(
        (row) =>
          !row.error && row.action !== "duplicate" && row.action !== "header",
      ).length ?? 0;
  return (
    <PracticePanel
      title="Thêm hàng loạt"
      description="Dán nhiều dòng hoặc hai cột từ Excel/Google Sheets. Tiếng Anh bên trái, tiếng Việt bên phải; các đáp án tiếng Anh thay thế ngăn bằng |."
    >
      <Text as="p">
        Ví dụ: heavy rain = mưa to. Có thể dùng tab, dấu =, : hoặc dấu - có
        khoảng trắng.
      </Text>
      <NativeSelect
        aria-label="Thứ tự cột"
        value={order}
        disabled={busy}
        onChange={(e) => {
          setOrder(e.target.value as Order);
          setRows(undefined);
          setMessage("");
        }}
      >
        <option value="en-vi">Anh → Việt</option>
        <option value="auto">Tự nhận diện (mặc định Anh bên trái)</option>
        <option value="vi-en">Việt → Anh</option>
      </NativeSelect>
      <Textarea
        aria-label="Dán nhiều collocations"
        rows={6}
        maxLength={200000}
        value={text}
        disabled={busy}
        placeholder={
          "heavy rain = mưa to\nmake a decision | reach a decision = đưa ra quyết định"
        }
        onChange={(e) => {
          setText(e.target.value);
          setRows(undefined);
          setMessage("");
        }}
      />
      <HStack gap={2} wrap="wrap">
        <Button
          type="button"
          variant="outline"
          disabled={busy || !text.trim()}
          onClick={() => {
            try {
              const next = previewPaste(text, items, order);
              setRows(next);
              setMessage(next.length ? "" : "Chưa có dòng dữ liệu.");
            } catch (e) {
              setMessage((e as Error).message);
              setRows(undefined);
            }
          }}
        >
          Xem trước dữ liệu dán
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy || !text}
          onClick={() => {
            setText("");
            setRows(undefined);
            setMessage("");
          }}
        >
          Xóa nội dung dán
        </Button>
      </HStack>
      {rows && (
        <VStack gap={3}>
          <Text>
            {rows.filter((r) => r.action === "add").length} mục mới ·{" "}
            {rows.filter((r) => r.action === "update").length} cập nhật ·{" "}
            {rows.filter((r) => r.action === "duplicate").length} trùng không
            đổi · {rows.filter((r) => r.error).length} dòng lỗi
          </Text>
          {rows.some((row) => row.action === "header") && (
            <Text>
              Đã nhận diện{" "}
              {rows.filter((row) => row.action === "header").length} dòng tiêu
              đề — bỏ qua, không đưa vào bài luyện.
            </Text>
          )}
          <Text color="secondary">
            Mục trùng nghĩa tiếng Việt sẽ được cập nhật bằng đáp án vừa dán. Giữ
            các mục cũ khác và lịch sử luyện tập.
          </Text>
          <VStack className="overflow-x-auto">
            <Table aria-label="Xem trước Collocations">
              <TableHeader>
                <TableRow>
                  <TableHead>Dòng</TableHead>
                  <TableHead>English</TableHead>
                  <TableHead>Tiếng Việt</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.line}>
                    <TableCell>{row.line}</TableCell>
                    <TableCell lang="en">{row.english.join(" / ")}</TableCell>
                    <TableCell>{row.meaning_vi}</TableCell>
                    <TableCell>
                      {row.error ??
                        (row.action === "add"
                          ? "Thêm mới"
                          : row.action === "update"
                            ? "Cập nhật"
                            : row.action === "header"
                              ? "Tiêu đề — bỏ qua"
                              : "Bỏ qua mục không đổi")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </VStack>
          {invalid && (
            <Text className="feedback-status" data-status="error">
              Hãy sửa dòng lỗi trong ô dán rồi xem trước lại. Chưa có dữ liệu
              nào được lưu.
            </Text>
          )}
          <Button
            type="button"
            disabled={busy || invalid || !changed}
            onClick={() => {
              setBusy(true);
              setMessage("");
              void importCollocations(text, order)
                .then(async (result) => {
                  await reload();
                  setText("");
                  setRows(undefined);
                  setMessage(
                    `Đã lưu ${result.saved} collocations, bỏ qua ${result.skipped} mục không đổi.`,
                  );
                })
                .catch((e) =>
                  setMessage(
                    e instanceof Error
                      ? e.message
                      : "Chưa nhập được, hãy thử lại.",
                  ),
                )
                .finally(() => setBusy(false));
            }}
          >
            Xác nhận nhập {changed} mục
          </Button>
        </VStack>
      )}
      {message && <Text role="status">{message}</Text>}
    </PracticePanel>
  );
}
