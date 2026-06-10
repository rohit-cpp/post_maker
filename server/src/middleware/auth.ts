import { Request, Response, NextFunction } from "express";

export interface AuthenticatedRequest extends Request {
  user?: { id: string; email?: string };
}

export const requireAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const { data: { user }, error } = await verifyInsforgeToken(token);
    if (error || !user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
};

async function verifyInsforgeToken(token: string) {
  const url = `${process.env.INSFORGE_URL!}/auth/v1/user`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  return {
    data: { user: res.ok ? data : null },
    error: res.ok ? null : data,
  };
}
