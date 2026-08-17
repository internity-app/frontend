import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { Save } from "lucide-react";
import { GradeRule } from "@/types";
import { gradeRuleSchema, GradeRuleInput } from "@/schemas";
import { useCreateGradeRuleMutation, useUpdateGradeRuleMutation } from "@/hooks/mutations/useGradeRuleMutations";

interface GradeRuleModalProps {
  isOpen: boolean;
  mode: "create" | "edit" | "view";
  gradeRule?: GradeRule | null;
  onClose: () => void;
}

export function GradeRuleModal({ isOpen, mode, gradeRule, onClose }: GradeRuleModalProps) {
  const isEdit = mode === "edit";
  const createMutation = useCreateGradeRuleMutation();
  const updateMutation = useUpdateGradeRuleMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GradeRuleInput>({
    resolver: zodResolver(gradeRuleSchema),
    defaultValues: {
      min_score: 0,
      max_score: 100,
      predicate: "",
      description: "",
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (isEdit && gradeRule) {
        reset({
          min_score: Number(gradeRule.min_score),
          max_score: Number(gradeRule.max_score),
          predicate: gradeRule.predicate,
          description: gradeRule.description || "",
        });
      } else {
        reset({
          min_score: 0,
          max_score: 100,
          predicate: "",
          description: "",
        });
      }
    }
  }, [isOpen, isEdit, gradeRule, reset]);

  const onSubmit = async (data: GradeRuleInput) => {
    try {
      if (isEdit && gradeRule) {
        await updateMutation.mutateAsync({
          id: gradeRule.id,
          payload: data,
        });
      } else {
        await createMutation.mutateAsync(data);
      }
      onClose();
    } catch (error) {
      console.error(error);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? "Edit Aturan Predikat" : "Tambah Aturan Predikat"}
      size="md"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-5">
        <div className="space-y-4">
          <Input
            label="Nama Predikat"
            placeholder="Contoh: Amat Baik, A, Sangat Kompeten"
            error={errors.predicate?.message}
            {...register("predicate")}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Nilai Minimal"
              type="number"
              step="0.01"
              placeholder="0"
              error={errors.min_score?.message}
              {...register("min_score", { valueAsNumber: true })}
            />
            <Input
              label="Nilai Maksimal"
              type="number"
              step="0.01"
              placeholder="100"
              error={errors.max_score?.message}
              {...register("max_score", { valueAsNumber: true })}
            />
          </div>

          <Input
            label="Deskripsi (Opsional)"
            placeholder="Keterangan singkat tentang predikat ini..."
            error={errors.description?.message}
            {...register("description")}
          />
        </div>

        <div className="pt-4 flex justify-end gap-3 border-t border-border">
          <Button type="button" variant="outline" onClick={onClose} disabled={isPending || isSubmitting}>
            Batal
          </Button>
          <Button type="submit" variant="solid" disabled={isPending || isSubmitting} className="flex items-center gap-2">
            <Save size={16} />
            {isPending || isSubmitting ? "Menyimpan..." : "Simpan Predikat"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
