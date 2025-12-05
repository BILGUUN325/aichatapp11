"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Image from "next/image";

interface Character {
  id: string;
  name: string;
  description: string;
  image: string;
  basePrompt?: string;
  greetingText?: string;
}

export default function AdminCharactersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      router.push("/auth/signin");
      return;
    }
    fetchCharacters();
  }, [session, status, router]);

  const fetchCharacters = async () => {
    try {
      const response = await fetch("/api/character");
      const data = await response.json();
      setCharacters(data);
    } catch (error) {
      console.error("Failed to fetch characters:", error);
    } finally {
      setLoading(false);
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Upload failed");
    }

    const data = await response.json();
    return data.url;
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);
    setCreateError(null);

    try {
      const formData = new FormData(event.currentTarget);
      const name = formData.get("name") as string;
      const description = formData.get("description") as string;
      const basePrompt = formData.get("basePrompt") as string;
      const greetingText = formData.get("greetingText") as string;
      const imageFile = formData.get("image") as File;

      if (!name.trim() || !description.trim() || !imageFile) {
        setCreateError("All fields are required");
        return;
      }

      // Validate image file
      if (!imageFile.type.startsWith("image/")) {
        setCreateError("Please select a valid image file");
        return;
      }

      if (imageFile.size > 5 * 1024 * 1024) { // 5MB limit
        setCreateError("Image file size must be less than 5MB");
        return;
      }

      // Upload image first
      const imageUrl = await uploadImage(imageFile);

      // Create character
      const response = await fetch("/api/character", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          image: imageUrl,
          basePrompt: basePrompt?.trim() || null,
          greetingText: greetingText?.trim() || null,
        }),
      });

      if (response.ok) {
        await fetchCharacters();
        setDialogOpen(false);
        (event.target as HTMLFormElement).reset();
        setCreateError(null);
      } else {
        setCreateError("Failed to create character");
      }
    } catch (error) {
      console.error("Failed to create character:", error);
      setCreateError("Failed to create character");
    } finally {
      setUploading(false);
    }
  };

  const deleteCharacter = async (id: string) => {
    if (!confirm("Are you sure you want to delete this character?")) {
      return;
    }

    try {
      const response = await fetch(`/api/character?id=${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        await fetchCharacters();
        setNotification({message: "Character deleted successfully", type: "success"});
        setTimeout(() => setNotification(null), 3000);
      } else {
        setNotification({message: "Failed to delete character", type: "error"});
        setTimeout(() => setNotification(null), 3000);
      }
    } catch (error) {
      console.error("Failed to delete character:", error);
      setNotification({message: "Failed to delete character", type: "error"});
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const openEditDialog = (character: Character) => {
    setEditingCharacter(character);
    setEditDialogOpen(true);
  };

  const onEditSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingCharacter) return;

    setUpdating(true);
    setEditError(null);

    try {
      const formData = new FormData(event.currentTarget);
      const name = formData.get("name") as string;
      const description = formData.get("description") as string;
      const basePrompt = formData.get("basePrompt") as string;
      const greetingText = formData.get("greetingText") as string;
      const imageFile = formData.get("image") as File;

      if (!name.trim() || !description.trim()) {
        setEditError("Name and description are required");
        return;
      }

      let imageUrl = editingCharacter.image;

      // Upload new image if provided
      if (imageFile && imageFile.size > 0) {
        // Validate image file
        if (!imageFile.type.startsWith("image/")) {
          setEditError("Please select a valid image file");
          return;
        }

        if (imageFile.size > 5 * 1024 * 1024) { // 5MB limit
          setEditError("Image file size must be less than 5MB");
          return;
        }

        imageUrl = await uploadImage(imageFile);
      }

      // Update character
      const response = await fetch(`/api/character?id=${editingCharacter.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          image: imageUrl,
          basePrompt: basePrompt?.trim() || null,
          greetingText: greetingText?.trim() || null,
        }),
      });

      if (response.ok) {
        await fetchCharacters();
        setEditDialogOpen(false);
        setEditingCharacter(null);
        setEditError(null);
      } else {
        setEditError("Failed to update character");
      }
    } catch (error) {
      console.error("Failed to update character:", error);
      setEditError("Failed to update character");
    } finally {
      setUpdating(false);
    }
  };

  if (status === "loading" || loading) {
    return <div>Loading...</div>;
  }

  if (!session) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg ${notification.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {notification.message}
          <button onClick={() => setNotification(null)} className="ml-4 font-bold">×</button>
        </div>
      )}
      <div className="container mx-auto py-8 px-4">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="p-8 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-indigo-600 text-white">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold">Character Management</h1>
                <p className="text-blue-100 mt-1">Manage your AI characters and their personalities</p>
              </div>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-white text-blue-600 hover:bg-blue-50 border-white">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Character
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-xl">Create New Character</DialogTitle>
                    <DialogDescription>Give your AI character a personality and appearance.</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={onSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-sm font-medium">Character Name</Label>
                      <Input
                        id="name"
                        name="name"
                        placeholder="e.g., Professor Sage"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="image" className="text-sm font-medium">Character Image</Label>
                      <Input
                        id="image"
                        name="image"
                        type="file"
                        accept="image/*"
                        required
                        className="w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description" className="text-sm font-medium">Personality & Description</Label>
                      <Input
                        id="description"
                        name="description"
                        placeholder="e.g., A wise ancient scholar who speaks in riddles"
                        required
                        className="w-full"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="basePrompt" className="text-sm font-medium">Base Prompt (Optional)</Label>
                      <textarea
                        id="basePrompt"
                        name="basePrompt"
                        placeholder="Enter the base prompt for this character..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical min-h-[100px]"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="greetingText" className="text-sm font-medium">Greeting Text (Optional)</Label>
                      <textarea
                        id="greetingText"
                        name="greetingText"
                        placeholder="Enter a custom greeting for this character..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical min-h-[80px]"
                      />
                    </div>
                    {createError && (
                      <div className="text-red-600 text-sm mt-2">{createError}</div>
                    )}
                    <div className="flex justify-end space-x-2 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={uploading}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        {uploading ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Creating...
                          </>
                        ) : (
                          "Create Character"
                        )}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>

              {/* Edit Character Dialog */}
              <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-xl">Edit Character</DialogTitle>
                    <DialogDescription>Update your AI character's information.</DialogDescription>
                  </DialogHeader>
                  {editingCharacter && (
                    <form onSubmit={onEditSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-name" className="text-sm font-medium">Character Name</Label>
                        <Input
                          id="edit-name"
                          name="name"
                          defaultValue={editingCharacter.name}
                          required
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-image" className="text-sm font-medium">Character Image (optional)</Label>
                        <Input
                          id="edit-image"
                          name="image"
                          type="file"
                          accept="image/*"
                          className="w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        <p className="text-xs text-gray-500">Leave empty to keep current image</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-description" className="text-sm font-medium">Personality & Description</Label>
                        <Input
                          id="edit-description"
                          name="description"
                          defaultValue={editingCharacter.description}
                          required
                          className="w-full"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-basePrompt" className="text-sm font-medium">Base Prompt (Optional)</Label>
                        <textarea
                          id="edit-basePrompt"
                          name="basePrompt"
                          defaultValue={editingCharacter.basePrompt || ''}
                          placeholder="Enter the base prompt for this character..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical min-h-[100px]"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-greetingText" className="text-sm font-medium">Greeting Text (Optional)</Label>
                        <textarea
                          id="edit-greetingText"
                          name="greetingText"
                          defaultValue={editingCharacter.greetingText || ''}
                          placeholder="Enter a custom greeting for this character..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-vertical min-h-[80px]"
                        />
                      </div>
                      {editError && (
                        <div className="text-red-600 text-sm mt-2">{editError}</div>
                      )}
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setEditDialogOpen(false);
                            setEditingCharacter(null);
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={updating}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          {updating ? (
                            <>
                              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                              Updating...
                            </>
                          ) : (
                            "Update Character"
                          )}
                        </Button>
                      </div>
                    </form>
                  )}
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="p-6">
            {characters.length === 0 ? (
              <div className="text-center py-16">
                <div className="mx-auto w-24 h-24 bg-gradient-to-br from-blue-100 to-indigo-200 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-gray-900">No characters yet</h3>
                <p className="mt-2 text-gray-600">Create your first AI character to get started with personalized conversations.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-200 bg-gray-50">
                      <TableHead className="font-semibold text-gray-900 py-4">Character</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Image</TableHead>
                      <TableHead className="font-semibold text-gray-900 py-4">Description</TableHead>
                      <TableHead className="font-semibold text-gray-900 w-24 py-4">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {characters.map((character) => (
                      <TableRow key={character.id} className="hover:bg-blue-50 transition-colors">
                        <TableCell className="py-4">
                          <div className="flex items-center space-x-3">
                            <div>
                              <div className="font-medium text-gray-900">{character.name}</div>
                              <div className="text-sm text-gray-500 font-mono">ID: {character.id.slice(0, 8)}...</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center space-x-3">
                            <Image
                              src={character.image}
                              alt={character.name}
                              width={48}
                              height={48}
                              className="object-cover rounded-lg border-2 border-gray-200 shadow-sm"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="max-w-xs truncate text-gray-700">{character.description}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(character)}
                              className="border-blue-600 text-blue-600 hover:bg-blue-50"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                              Edit
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteCharacter(character.id)}
                              className="bg-red-600 hover:bg-red-700 text-white"
                            >
                              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
