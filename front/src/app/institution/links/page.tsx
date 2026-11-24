"use client";

import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useSession } from "next-auth/react";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { inviteUrl } from "@/lib/inviteAttribution";

interface InviteLink {
  id: string;
  groupName: string;
  groupSlug: string;
  createdAt: string;
}

const API = "/api/institution/invite-links";
const MAX_GROUP_NAME_LENGTH = 64;

const CREATE_ERRORS: Record<string, string> = {
  group_exists: "Já existe um link para esse grupo.",
  invalid_group_name: "Use pelo menos uma letra ou um número no nome.",
  invalid: `Use um nome de 1 a ${MAX_GROUP_NAME_LENGTH} caracteres.`,
};
const GENERIC_ERROR = "Não foi possível falar com o servidor. Tente de novo.";

/**
 * Invite links of the institution, one per group, as in the Guardião
 * `institution/links` page at ff7b02fa. The institution types a free group
 * name, and the back derives the slug. The institution slug comes from the
 * session, never from this page.
 */
export default function InstitutionLinksPage() {
  const { data: session } = useSession();
  const institutionSlug = session?.user?.institutionSlug ?? "";

  const [links, setLinks] = useState<InviteLink[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<InviteLink | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    message: string;
    severity: "success" | "error";
  } | null>(null);
  const [origin, setOrigin] = useState("");

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const response = await fetch(API);
      if (!response.ok) throw new Error(String(response.status));
      setLinks((await response.json()) as InviteLink[]);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    void load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const name = groupName.trim();
    if (!name) return;
    setCreating(true);
    setCreateError(null);
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupName: name }),
      });
      if (response.ok) {
        const link = (await response.json()) as InviteLink;
        setLinks((current) => [link, ...(current ?? [])]);
        setGroupName("");
        return;
      }
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setCreateError(CREATE_ERRORS[body?.error ?? ""] ?? GENERIC_ERROR);
    } catch {
      setCreateError(GENERIC_ERROR);
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`${API}/${pendingDelete.id}`, {
        method: "DELETE",
      });
      if (response.status !== 204 && response.status !== 404) {
        throw new Error(String(response.status));
      }
      const deleted = pendingDelete.id;
      setLinks((current) => current?.filter((l) => l.id !== deleted) ?? null);
      setPendingDelete(null);
    } catch {
      setDeleteError(GENERIC_ERROR);
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setNotice({ message: "Link copiado.", severity: "success" });
    } catch {
      setNotice({
        message: "Não foi possível copiar. Selecione o link e copie à mão.",
        severity: "error",
      });
    }
  }

  function closeDelete() {
    setPendingDelete(null);
    setDeleteError(null);
  }

  return (
    <Box sx={{ maxWidth: 960 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        Links de convite
      </Typography>
      <Typography sx={{ mb: 3, color: "text.secondary" }}>
        Crie um link para cada grupo e envie para quem vai jogar. O jogo abre
        sem cadastro, e o painel conta quem entrou pelo link.
      </Typography>

      <Paper
        component="form"
        onSubmit={handleCreate}
        sx={{
          p: 3,
          mb: 4,
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Typography variant="h6" component="h2">
          Criar link
        </Typography>
        <TextField
          label="Nome do grupo"
          placeholder="Equipe de vendas"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          disabled={creating}
          slotProps={{ htmlInput: { maxLength: MAX_GROUP_NAME_LENGTH } }}
          helperText={`${groupName.length}/${MAX_GROUP_NAME_LENGTH} caracteres`}
          required
        />
        {createError ? <Alert severity="error">{createError}</Alert> : null}
        <Button
          type="submit"
          variant="contained"
          disabled={creating || groupName.trim().length === 0}
          sx={{ alignSelf: "flex-start" }}
        >
          Criar link
        </Button>
      </Paper>

      <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
        Meus links
      </Typography>
      {loadError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={() => void load()}>
              Tentar de novo
            </Button>
          }
        >
          Não foi possível carregar os links.
        </Alert>
      ) : links === null ? (
        <CircularProgress aria-label="Carregando os links" />
      ) : links.length === 0 ? (
        <Typography sx={{ color: "text.secondary" }}>
          Nenhum link criado ainda.
        </Typography>
      ) : (
        <TableContainer component={Paper}>
          <Table aria-label="Meus links">
            <TableHead>
              <TableRow>
                <TableCell>Grupo</TableCell>
                <TableCell>Link</TableCell>
                <TableCell align="right">Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {links.map((link) => {
                const url = inviteUrl(origin, institutionSlug, link.groupSlug);
                return (
                  <TableRow key={link.id}>
                    <TableCell>{link.groupName}</TableCell>
                    <TableCell sx={{ wordBreak: "break-all" }}>{url}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                      <IconButton
                        aria-label={`Copiar o link de ${link.groupName}`}
                        onClick={() => void handleCopy(url)}
                        size="small"
                      >
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        aria-label={`Apagar o link de ${link.groupName}`}
                        onClick={() => setPendingDelete(link)}
                        size="small"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Snackbar
        open={notice !== null}
        autoHideDuration={3000}
        onClose={() => setNotice(null)}
      >
        {notice ? (
          <Alert severity={notice.severity} onClose={() => setNotice(null)}>
            {notice.message}
          </Alert>
        ) : undefined}
      </Snackbar>

      <Dialog open={pendingDelete !== null} onClose={closeDelete}>
        <DialogTitle>Apagar o link?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            O link de <strong>{pendingDelete?.groupName}</strong> deixa de
            funcionar. Quem abrir o link depois disso joga sem contar para a
            instituição. O que já foi jogado por ele continua no painel.
          </DialogContentText>
          {deleteError ? (
            <Alert severity="error" sx={{ mt: 2 }}>
              {deleteError}
            </Alert>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDelete}>Cancelar</Button>
          <Button
            color="error"
            onClick={() => void handleConfirmDelete()}
            disabled={deleting}
          >
            Apagar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
