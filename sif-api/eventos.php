<?php
require_once 'db.php';
require_once 'api_guard.php'; // decodifica envios do front + exige login para gravar
require_once 'image_utils.php';
header('Content-Type: application/json');
$method = $_SERVER['REQUEST_METHOD'];

// ─── GET ────────────────────────────────────────────────────
if ($method == 'GET') {
    if (isset($_GET['slug'])) {
        $stmt = $pdo->prepare("SELECT * FROM eventos WHERE slug = ?" . (sif_is_admin() ? '' : ' AND active = 1'));
        $stmt->execute([$_GET['slug']]);
        $event = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$event) { http_response_code(404); echo json_encode(['error' => 'Não encontrado']); exit; }
        if ($event && $event['extra_data']) {
            $extra = json_decode($event['extra_data'], true);
            if (is_array($extra)) {
                // extra_data não pode sobrescrever colunas (id, slug, active...)
                $event = array_merge(array_diff_key($extra, $event), $event);
            }
        }
        echo json_encode($event);
    } else {
        // Admin requests all; public requests only active=1
        $adminMode = isset($_GET['admin']) && $_GET['admin'] === '1' && sif_is_admin(); // itens ocultos só com login
        if ($adminMode) {
            $stmt = $pdo->query("SELECT * FROM eventos ORDER BY created_at DESC");
        } else {
            // Lista pública: só o que o card usa (o conteúdo completo vem ao abrir o evento)
            $rows = $pdo->query("SELECT id, slug, title, `date`, event_date, `time`, location, image_url, extra_data, status, active, created_at FROM eventos WHERE active = 1 ORDER BY created_at DESC")->fetchAll(PDO::FETCH_ASSOC);
            foreach ($rows as &$r) {
                $x = json_decode($r['extra_data'] ?? '', true);
                $r['card_image'] = is_array($x) ? (string)($x['card_image'] ?? '') : '';
                unset($r['extra_data']);
            }
            unset($r);
            echo json_encode($rows);
            exit;
        }
        echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }
    exit;
}

// ─── POST (CREATE / UPDATE / TOGGLE ACTIVE) ─────────────────
if ($method == 'POST') {

    // Quick toggle: active/inactive without full form
    if (isset($_POST['toggle_active'])) {
        $id     = $_POST['id']     ?? null;
        $active = ((int)($_POST['active'] ?? 1)) ? 1 : 0;
        if (!$id) {
            echo json_encode(["status" => "error", "message" => "ID não informado."]);
            exit;
        }
        $pdo->prepare("UPDATE eventos SET active = ? WHERE id = ?")->execute([$active, $id]);
        echo json_encode(["status" => "success"]);
        exit;
    }

    function uploadEventFile($file, $subpath) {
        if (!isset($file) || $file['error'] !== UPLOAD_ERR_OK) return null;
        $dir = "uploads/" . $subpath . "/";
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $ext  = sif_safe_ext($file['tmp_name'], 'image', $file['name']); // tipo real, não o nome
        if (!$ext) return null;
        $name = time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $target = $dir . $name;
        if (move_uploaded_file($file['tmp_name'], $target)) {
            $webp = convertToWebp($target);
            return $webp ?: str_replace('\\', '/', $target);
        }
        return null;
    }

    $id          = $_POST['id']          ?? null;
    $slug        = $_POST['slug']        ?? '';
    $title       = $_POST['title']       ?? '';
    $description = sif_clean_html($_POST['description'] ?? '');
    $event_date  = !empty($_POST['event_date']) ? $_POST['event_date'] : null;
    // Gera o texto exibido (campo 'date') automaticamente a partir do event_date.
    // Mantemos o campo 'date' por compatibilidade com leitura antiga.
    $date = $_POST['date'] ?? '';
    if ($event_date) {
        $meses = [1=>'Jan',2=>'Fev',3=>'Mar',4=>'Abr',5=>'Mai',6=>'Jun',7=>'Jul',8=>'Ago',9=>'Set',10=>'Out',11=>'Nov',12=>'Dez'];
        $ts = strtotime($event_date);
        if ($ts) {
            $d = (int)date('d', $ts);
            $m = (int)date('n', $ts);
            $y = date('Y', $ts);
            $date = "$d $meses[$m] $y";
        }
    }
    $time        = $_POST['time']        ?? '';
    $location    = $_POST['location']    ?? '';
    $video_url   = $_POST['video_url']   ?? '';
    $extra_data  = sif_clean_json($_POST['extra_data']  ?? null);
    $active      = isset($_POST['active']) ? (int)$_POST['active'] : 1;
    // Na edição, se o formulário não mandar 'active', mantém o estado atual (não republica item oculto)
    $activeUpd  = isset($_POST['active']) ? (int)$_POST['active'] : null;
    $image_url_fallback = $_POST['image_url'] ?? '';
    // Status manual: '' = automático pela data; 'Em Andamento' / 'Concluído' forçam
    $status       = mb_substr(trim($_POST['status'] ?? ''), 0, 40);
    $removeImage  = ($_POST['remove_image'] ?? '') === '1'; // botão "remover imagem" do painel

    if (empty($title)) {
        echo json_encode(["status" => "error", "message" => "Título obrigatório."]);
        exit;
    }

    $image_url = uploadEventFile($_FILES['image'] ?? null, 'eventos/images');
    // Arquivo enviado mas recusado (tipo/tamanho): avisa em vez de salvar sem a imagem
    if (!$image_url && isset($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
        echo json_encode(["status" => "error", "success" => false, "message" => "A imagem não foi aceita. Use JPG, PNG, WebP ou GIF de até 10 MB."]);
        exit;
    }
    if (!$image_url && $image_url_fallback) {
        $image_url = $image_url_fallback;
    }

    if ($id) {
        $stmt = $pdo->prepare(
            "UPDATE eventos SET
                slug=?, title=?, description=?, date=?, event_date=?, time=?,
                location=?, video_url=?, extra_data=?, active=COALESCE(?, active), status=?,
                image_url = CASE WHEN ? IS NOT NULL THEN ? WHEN ? = 1 THEN '' ELSE image_url END
             WHERE id=?"
        );
        $stmt->execute([
            $slug, $title, $description, $date, $event_date, $time,
            $location, $video_url, $extra_data, $activeUpd, $status,
            $image_url, $image_url, $removeImage ? 1 : 0, $id
        ]);
    } else {
        $stmt = $pdo->prepare(
            "INSERT INTO eventos (slug, title, description, date, event_date, time, location, video_url, extra_data, image_url, active, status)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
        );
        $stmt->execute([
            $slug, $title, $description, $date, $event_date, $time,
            $location, $video_url, $extra_data, $image_url, $active, $status
        ]);
    }

    echo json_encode(["status" => "success"]);
    exit;
}

// ─── DELETE ─────────────────────────────────────────────────
if ($method == 'DELETE') {
    if (empty($_GET['id'])) {
        echo json_encode(["status" => "error", "message" => "ID não informado."]);
        exit;
    }
    $pdo->prepare("DELETE FROM eventos WHERE id = ?")->execute([$_GET['id']]);
    echo json_encode(["status" => "success"]);
    exit;
}

http_response_code(405);
echo json_encode(["error" => "Método não permitido"]);
